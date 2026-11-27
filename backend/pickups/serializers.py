from rest_framework import serializers
from .models import Pickup


def _build_full_address(street, city=None, pincode=None):
    """Join non-empty address parts without repeating city or pincode."""
    parts = []
    street_clean = (street or '').strip()
    if street_clean:
        parts.append(street_clean)
    lower_street = street_clean.lower()

    city_clean = (city or '').strip()
    if city_clean and city_clean.lower() not in lower_street:
        parts.append(city_clean)

    pin_clean = (pincode or '').strip()
    if pin_clean and pin_clean.lower() not in lower_street:
        parts.append(pin_clean)

    return ', '.join(parts)


class PickupSerializer(serializers.ModelSerializer):
    donation_request_id = serializers.ReadOnlyField(source='donation_request.id')
    donation_title = serializers.ReadOnlyField(source='donation_request.donation.title')
    donation_category = serializers.ReadOnlyField(source='donation_request.donation.category')
    quantity = serializers.ReadOnlyField(source='donation_request.requested_quantity')
    unit = serializers.ReadOnlyField(source='donation_request.donation.unit')
    pickup_deadline = serializers.ReadOnlyField(source='donation_request.donation.pickup_deadline')
    pickup_location = serializers.ReadOnlyField(source='donation_request.donation.pickup_location')
    pickup_city = serializers.ReadOnlyField(source='donation_request.donation.city')
    pickup_pincode = serializers.ReadOnlyField(source='donation_request.donation.pincode')
    pickup_full_address = serializers.SerializerMethodField()
    donor_username = serializers.ReadOnlyField(source='donation_request.donation.donor.username')
    donor_phone = serializers.ReadOnlyField(source='donation_request.donation.donor.phone')
    receiver_username = serializers.ReadOnlyField(source='donation_request.receiver.username')
    receiver_org_name = serializers.SerializerMethodField()
    receiver_phone = serializers.ReadOnlyField(source='donation_request.receiver.phone')
    receiver_address = serializers.SerializerMethodField()
    receiver_city = serializers.SerializerMethodField()
    receiver_pincode = serializers.SerializerMethodField()
    delivery_full_address = serializers.SerializerMethodField()
    volunteer_username = serializers.ReadOnlyField(source='volunteer.username')
    volunteer_phone = serializers.ReadOnlyField(source='volunteer.phone')
    volunteer_vehicle = serializers.SerializerMethodField()
    display_otp = serializers.SerializerMethodField()

    class Meta:
        model = Pickup
        fields = [
            'id', 'donation_request_id', 'donation_title', 'donation_category',
            'quantity', 'unit', 'pickup_deadline', 'pickup_location',
            'pickup_city', 'pickup_pincode', 'pickup_full_address',
            'donor_username', 'donor_phone', 'receiver_username',
            'receiver_org_name', 'receiver_phone', 'receiver_address',
            'receiver_city', 'receiver_pincode', 'delivery_full_address',
            'volunteer', 'volunteer_username', 'volunteer_phone', 'volunteer_vehicle', 'status', 'display_otp',
            'pickup_time', 'delivery_time', 'volunteer_notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'status', 'created_at', 'updated_at']

    def _get_receiver_profile_attr(self, obj, attr):
        receiver = obj.donation_request.receiver
        if hasattr(receiver, 'org_profile'):
            val = getattr(receiver.org_profile, attr, None)
            if val:
                return val
        return getattr(receiver, attr, None) or ''

    def get_pickup_full_address(self, obj):
        donation = obj.donation_request.donation
        return _build_full_address(
            donation.pickup_location or donation.donor.address,
            donation.city or donation.donor.city,
            donation.pincode or donation.donor.pincode,
        )

    def get_receiver_address(self, obj):
        return self._get_receiver_profile_attr(obj, 'address')

    def get_receiver_city(self, obj):
        return self._get_receiver_profile_attr(obj, 'city')

    def get_receiver_pincode(self, obj):
        return self._get_receiver_profile_attr(obj, 'pincode')

    def get_delivery_full_address(self, obj):
        return _build_full_address(
            self.get_receiver_address(obj),
            self.get_receiver_city(obj),
            self.get_receiver_pincode(obj),
        )

    def get_volunteer_vehicle(self, obj):
        if obj.volunteer and hasattr(obj.volunteer, 'volunteer_profile'):
            return obj.volunteer.volunteer_profile.vehicle_type
        return 'Bike'

    def get_receiver_org_name(self, obj):
        if hasattr(obj.donation_request.receiver, 'org_profile'):
            return obj.donation_request.receiver.org_profile.organisation_name
        return obj.donation_request.receiver.username

    def get_display_otp(self, obj):
        # Reveal OTP to the donor (who owns the food and gives it to volunteer) or admin
        request = self.context.get('request')
        if request and (request.user == obj.donation_request.donation.donor or request.user.role == 'ADMIN'):
            return obj.otp_code
        return None
