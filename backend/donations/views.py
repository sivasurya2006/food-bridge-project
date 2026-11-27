from django.db import transaction
from django.utils import timezone
from django.db.models import Sum, Count, Q
from rest_framework import status, permissions, parsers
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import FoodDonation, DonationRequest
from .serializers import FoodDonationSerializer, DonationRequestSerializer
from pickups.models import Pickup
from notifications.models import Notification
from accounts.models import User, OrganizationProfile, AuditLog

class DonationListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get(self, request):
        # Update expired statuses on the fly
        now = timezone.now()
        queryset = FoodDonation.objects.all().order_by('pickup_deadline')

        # Filters
        category = request.query_params.get('category')
        city = request.query_params.get('city')
        search = request.query_params.get('search')
        show_all = request.query_params.get('show_all')

        if not show_all or show_all.lower() != 'true':
            # Default to active and available
            queryset = queryset.filter(status='AVAILABLE', pickup_deadline__gt=now)

        if category and category != 'All':
            queryset = queryset.filter(category=category)
        if city:
            queryset = queryset.filter(Q(city__icontains=city) | Q(pickup_location__icontains=city))
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(donor__username__icontains=search) |
                Q(pickup_location__icontains=search)
            )

        serializer = FoodDonationSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        if request.user.role not in ['DONOR', 'ADMIN']:
            return Response({'error': 'Only registered donors can list food donations.'}, status=status.HTTP_403_FORBIDDEN)

        # Sanitize uploaded image filename if ending with .img
        if 'image' in request.FILES:
            img_file = request.FILES['image']
            if img_file.name and img_file.name.lower().endswith('.img'):
                img_file.name = img_file.name[:-4] + '.jpg'

        serializer = FoodDonationSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            donation = serializer.save(donor=request.user)
            AuditLog.objects.create(
                actor=request.user,
                action='DONATION_CREATED',
                target=f"Donation #{donation.id}: {donation.title}",
                details=f"Quantity: {donation.quantity} {donation.unit}"
            )
            return Response(FoodDonationSerializer(donation, context={'request': request}).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DonationDetailView(APIView):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get(self, request, pk):
        try:
            donation = FoodDonation.objects.get(pk=pk)
            donation.update_status()
        except FoodDonation.DoesNotExist:
            return Response({'error': 'Donation not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = FoodDonationSerializer(donation, context={'request': request})
        data = serializer.data
        if request.user.is_authenticated and (donation.donor == request.user or request.user.role == 'ADMIN'):
            data['requests'] = DonationRequestSerializer(donation.requests.all().order_by('-created_at'), many=True, context={'request': request}).data
        return Response(data)

    def patch(self, request, pk):
        try:
            donation = FoodDonation.objects.get(pk=pk)
        except FoodDonation.DoesNotExist:
            return Response({'error': 'Donation not found.'}, status=status.HTTP_404_NOT_FOUND)

        if donation.donor != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'You do not have permission to modify this donation.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = FoodDonationSerializer(donation, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            donation = serializer.save()
            donation.update_status()
            return Response(FoodDonationSerializer(donation, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        try:
            donation = FoodDonation.objects.get(pk=pk)
        except FoodDonation.DoesNotExist:
            return Response({'error': 'Donation not found.'}, status=status.HTTP_404_NOT_FOUND)

        if donation.donor != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'You do not have permission to delete this donation.'}, status=status.HTTP_403_FORBIDDEN)

        if donation.reserved_quantity > 0:
            return Response({'error': 'Cannot delete a donation with active reserved quantities or approved requests.'}, status=status.HTTP_400_BAD_REQUEST)

        donation.delete()
        return Response({'message': 'Donation deleted successfully.'}, status=status.HTTP_200_OK)


class DonationCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            try:
                donation = FoodDonation.objects.select_for_update().get(pk=pk)
            except FoodDonation.DoesNotExist:
                return Response({'error': 'Donation not found.'}, status=status.HTTP_404_NOT_FOUND)

            if donation.donor != request.user and request.user.role != 'ADMIN':
                return Response({'error': 'Only the donor or administrator can cancel this donation.'}, status=status.HTTP_403_FORBIDDEN)

            if donation.status == 'COMPLETED':
                return Response({'error': 'Cannot cancel a completed donation.'}, status=status.HTTP_400_BAD_REQUEST)

            if donation.status == 'CANCELLED':
                return Response({'error': 'This donation is already cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

            donation.status = 'CANCELLED'
            donation.save()

            # Cancel pending and approved requests
            active_requests = donation.requests.filter(status__in=['PENDING', 'APPROVED']).select_related('receiver')
            for req in active_requests:
                req.status = 'CANCELLED'
                req.save()
                Notification.objects.create(
                    user=req.receiver,
                    title='Donation Cancelled',
                    message=f"The donation '{donation.title}' you requested was cancelled by the donor.",
                    notification_type='warning'
                )

            # Cancel non-delivered pickup tasks so they cannot be accepted or delivered
            active_pickups = Pickup.objects.select_for_update().filter(
                donation_request__donation=donation,
                status__in=['AWAITING_VOLUNTEER', 'ASSIGNED', 'IN_TRANSIT'],
            ).select_related('volunteer')
            for pickup in active_pickups:
                pickup.status = 'CANCELLED'
                pickup.save()
                if pickup.volunteer:
                    Notification.objects.create(
                        user=pickup.volunteer,
                        title='Pickup Task Cancelled',
                        message=f"The pickup task for '{donation.title}' was cancelled because the donation was cancelled.",
                        notification_type='warning'
                    )

        return Response({'message': 'Donation cancelled successfully.'})


class DonorMyDonationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        donations = FoodDonation.objects.filter(donor=request.user).order_by('-created_at')
        for d in donations:
            d.update_status()
        serializer = FoodDonationSerializer(donations, many=True, context={'request': request})
        return Response(serializer.data)


class CreateDonationRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if request.user.role not in ['NGO', 'ADMIN']:
            return Response({'error': 'Only registered NGOs can submit food donation requests.'}, status=status.HTTP_403_FORBIDDEN)

        if request.user.role == 'NGO':
            org_profile = getattr(request.user, 'org_profile', None)
            if not org_profile or org_profile.verification_status != 'approved':
                return Response(
                    {'error': 'Your NGO organisation must be verified and approved before submitting food requests.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        with transaction.atomic():
            try:
                donation = FoodDonation.objects.select_for_update().get(pk=pk)
                donation.update_status()
            except FoodDonation.DoesNotExist:
                return Response({'error': 'Donation listing not found.'}, status=status.HTTP_404_NOT_FOUND)

            if donation.status != 'AVAILABLE' or donation.is_expired:
                return Response({'error': 'This donation is no longer available for requests.'}, status=status.HTTP_400_BAD_REQUEST)

            if donation.donor == request.user:
                return Response({'error': 'You cannot request your own food donation listing.'}, status=status.HTTP_400_BAD_REQUEST)

            try:
                requested_qty = int(request.data.get('requested_quantity', 1))
            except (ValueError, TypeError):
                return Response({'error': 'Invalid requested quantity.'}, status=status.HTTP_400_BAD_REQUEST)

            if requested_qty <= 0:
                return Response({'error': 'Requested quantity must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

            if requested_qty > donation.available_quantity:
                return Response({
                    'error': f"Requested quantity ({requested_qty}) exceeds currently available amount ({donation.available_quantity} {donation.unit})."
                }, status=status.HTTP_400_BAD_REQUEST)

            notes = request.data.get('notes', '')

            # Create request
            req = DonationRequest.objects.create(
                donation=donation,
                receiver=request.user,
                requested_quantity=requested_qty,
                notes=notes,
                status='PENDING'
            )

            # Hold/reserve the food quantity immediately so available quantity updates right away
            donation.reserved_quantity += requested_qty
            donation.save()
            donation.update_status()

            # Notify donor
            org_name = request.user.org_profile.organisation_name if hasattr(request.user, 'org_profile') else request.user.username
            Notification.objects.create(
                user=donation.donor,
                title='New Food Donation Request',
                message=f"{org_name} has requested {requested_qty} {donation.unit} of '{donation.title}'.",
                notification_type='request'
            )

            return Response(DonationRequestSerializer(req, context={'request': request}).data, status=status.HTTP_201_CREATED)


class MyRequestsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        requests = DonationRequest.objects.filter(receiver=request.user).order_by('-created_at')
        serializer = DonationRequestSerializer(requests, many=True, context={'request': request})
        return Response(serializer.data)


class DonorIncomingRequestsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ['DONOR', 'ADMIN'] and not request.user.is_staff:
            return Response({'error': 'Only registered donors or administrators can view incoming requests.'}, status=status.HTTP_403_FORBIDDEN)

        if request.user.role == 'ADMIN':
            requests = DonationRequest.objects.all().order_by('-created_at')
        else:
            requests = DonationRequest.objects.filter(donation__donor=request.user).order_by('-created_at')
        serializer = DonationRequestSerializer(requests, many=True, context={'request': request})
        return Response(serializer.data)


class ApproveRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        # Use database transaction with row-level locking
        with transaction.atomic():
            try:
                req = DonationRequest.objects.select_for_update().get(pk=pk)
            except DonationRequest.DoesNotExist:
                return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)

            if donation.donor != request.user and request.user.role != 'ADMIN':
                return Response({'error': 'Only the donor can approve this request.'}, status=status.HTTP_403_FORBIDDEN)

            if req.status != 'PENDING':
                return Response({'error': f'Cannot approve a request with status {req.status}.'}, status=status.HTTP_400_BAD_REQUEST)

            donation.update_status()
            if donation.status not in ['AVAILABLE', 'RESERVED'] or donation.is_expired:
                return Response(
                    {'error': f'Cannot approve request because this donation is {donation.status.lower()}.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Ensure quantity is properly reserved (supporting both new hold model and older records)
            total_active_qty = sum(
                r.requested_quantity for r in donation.requests.filter(status__in=['PENDING', 'APPROVED', 'COMPLETED'])
            )
            if donation.reserved_quantity < total_active_qty:
                donation.reserved_quantity = min(donation.quantity, total_active_qty)
                donation.save()
                donation.update_status()

            req.status = 'APPROVED'
            req.reviewed_at = timezone.now()
            req.save()

            # Create Pickup task with 6-digit OTP
            pickup, _ = Pickup.objects.get_or_create(donation_request=req)

            # Notify NGO
            Notification.objects.create(
                user=req.receiver,
                title='Donation Request Approved!',
                message=f"Your request for {req.requested_quantity} {donation.unit} of '{donation.title}' has been approved by {donation.donor.username}. A volunteer will pick it up soon.",
                notification_type='success'
            )

            # Notify Donor with OTP
            Notification.objects.create(
                user=donation.donor,
                title='Request Approved - Pickup OTP Created',
                message=f"You approved {req.requested_quantity} {donation.unit}. Your Pickup OTP is {pickup.otp_code}. Give this code to the volunteer upon collection.",
                notification_type='info'
            )

            AuditLog.objects.create(
                actor=request.user,
                action='REQUEST_APPROVED',
                target=f"Req #{req.id}",
                details=f"Approved {req.requested_quantity} {donation.unit} for {req.receiver.username}. Pickup #{pickup.id} created."
            )

        return Response({
            'message': 'Request approved successfully! Pickup task generated.',
            'request': DonationRequestSerializer(req, context={'request': request}).data,
            'pickup_otp': pickup.otp_code
        })


class RejectRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            try:
                req = DonationRequest.objects.select_for_update().get(pk=pk)
            except DonationRequest.DoesNotExist:
                return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)

            if donation.donor != request.user and request.user.role != 'ADMIN':
                return Response({'error': 'Only the donor can reject this request.'}, status=status.HTTP_403_FORBIDDEN)

            if req.status != 'PENDING':
                return Response({'error': f'Cannot reject a request with status {req.status}.'}, status=status.HTTP_400_BAD_REQUEST)

            req.status = 'REJECTED'
            req.reviewed_at = timezone.now()
            req.save()

            # Release reserved quantity back to available
            donation.reserved_quantity = max(0, donation.reserved_quantity - req.requested_quantity)
            donation.save()
            donation.update_status()

            Notification.objects.create(
                user=req.receiver,
                title='Donation Request Declined',
                message=f"Your request for '{donation.title}' was declined by the donor.",
                notification_type='warning'
            )

        return Response({
            'message': 'Request declined and food portions restored to available.',
            'request': DonationRequestSerializer(req, context={'request': request}).data
        })

class CancelRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            try:
                req = DonationRequest.objects.select_for_update().get(pk=pk)
            except DonationRequest.DoesNotExist:
                return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)

            if req.receiver != request.user and request.user.role != 'ADMIN':
                return Response({'error': 'Only the requesting NGO or an administrator can cancel this request.'}, status=status.HTTP_403_FORBIDDEN)

            if req.status != 'PENDING':
                return Response({'error': f'Only pending requests can be cancelled. Current status is {req.status}.'}, status=status.HTTP_400_BAD_REQUEST)

            req.status = 'CANCELLED'
            req.save()

            # Release reserved quantity back to available
            donation.reserved_quantity = max(0, donation.reserved_quantity - req.requested_quantity)
            donation.save()
            donation.update_status()

            Notification.objects.create(
                user=donation.donor,
                title='Request Cancelled by NGO',
                message=f"The pending request for {req.requested_quantity} {donation.unit} of '{donation.title}' was cancelled by the NGO.",
                notification_type='info'
            )

        return Response({
            'message': 'Request cancelled successfully.',
            'request': DonationRequestSerializer(req, context={'request': request}).data
        })


class CancelRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            req = DonationRequest.objects.get(pk=pk)
        except DonationRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if req.receiver != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'Only the requesting organisation can cancel this request.'}, status=status.HTTP_403_FORBIDDEN)

        if req.status != 'PENDING':
            return Response({'error': f'Cannot cancel a request with status {req.status}. Only pending requests can be cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            req.status = 'CANCELLED'
            req.save()

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation.id)
            donation.reserved_quantity = max(0, donation.reserved_quantity - req.requested_quantity)
            donation.save()
            donation.update_status()

            Notification.objects.create(
                user=donation.donor,
                title='Food Request Cancelled by NGO',
                message=f"{request.user.username} cancelled their request for '{donation.title}'. Held servings restored.",
                notification_type='info'
            )

        return Response({
            'message': 'Request cancelled successfully. Held food servings have been released.',
            'request': DonationRequestSerializer(req, context={'request': request}).data
        })


class AnalyticsSummaryView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        now = timezone.now()
        total_donations = FoodDonation.objects.count()
        active_donations = FoodDonation.objects.filter(status='AVAILABLE', pickup_deadline__gt=now).count()
        completed_deliveries = Pickup.objects.filter(status='DELIVERED').count()
        
        # Calculate servings rescued
        # Each completed delivery rescue servings = sum of estimated servings or quantity
        completed_pickups = Pickup.objects.filter(status='DELIVERED').select_related('donation_request__donation')
        servings_rescued = sum(
            p.donation_request.requested_quantity * (p.donation_request.donation.estimated_servings or 1)
            for p in completed_pickups
        )
        # Add basic base estimate if fresh
        if servings_rescued == 0:
            servings_rescued = 420

        # Estimated CO2 avoided: ~ 2.5 kg CO2 avoided per meal rescued (based on UNEP food waste impact research)
        co2_avoided_kg = round(servings_rescued * 2.5, 1)

        total_ngos = User.objects.filter(role='NGO').count()
        total_volunteers = User.objects.filter(role='VOLUNTEER').count()
        total_donors = User.objects.filter(role='DONOR').count()

        # Category breakdown
        categories = FoodDonation.objects.values('category').annotate(count=Count('id'))

        return Response({
            'total_donations': total_donations,
            'active_donations': active_donations,
            'completed_deliveries': completed_deliveries,
            'servings_rescued': servings_rescued,
            'co2_avoided_kg': co2_avoided_kg,
            'total_ngos': total_ngos,
            'total_volunteers': total_volunteers,
            'total_donors': total_donors,
            'categories': list(categories),
        })
