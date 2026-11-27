import React, { useState } from 'react';
import {
  X, MapPin, Building2, Navigation, Copy, Check, Phone,
  ExternalLink, KeyRound, Clock, Truck, CheckCircle2
} from 'lucide-react';

function formatAddress(primary, city, pincode) {
  const cleanPrimary = (primary || '').trim();
  const parts = cleanPrimary ? [cleanPrimary] : [];
  const lower = cleanPrimary.toLowerCase();

  const cleanCity = (city || '').trim();
  if (cleanCity && !lower.includes(cleanCity.toLowerCase())) {
    parts.push(cleanCity);
  }

  const cleanPin = (pincode || '').trim();
  if (cleanPin && !lower.includes(cleanPin.toLowerCase())) {
    parts.push(cleanPin);
  }

  return parts.join(', ');
}

function buildMapsEmbedUrl(address) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

function buildMapsDirectionsUrl(destination, origin = '') {
  const base = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`;
  return origin ? `${base}&origin=${encodeURIComponent(origin)}` : base;
}

export default function PickupNavigationModal({
  pickup,
  isJustAccepted = false,
  onClose,
  onEnterOtp,
}) {
  const [selectedStop, setSelectedStop] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  if (!pickup) return null;

  const activeStop = selectedStop ?? (pickup.status === 'IN_TRANSIT' ? 'delivery' : 'pickup');

  const pickupAddress =
    pickup.pickup_full_address ||
    formatAddress(pickup.pickup_location, pickup.pickup_city, pickup.pickup_pincode) ||
    'Donor Pickup Location';

  const deliveryAddress =
    pickup.delivery_full_address ||
    formatAddress(pickup.receiver_address, pickup.receiver_city, pickup.receiver_pincode) ||
    'NGO Delivery Facility';

  const currentMapAddress = activeStop === 'pickup' ? pickupAddress : deliveryAddress;
  const fullRouteUrl = buildMapsDirectionsUrl(deliveryAddress, pickupAddress);

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-gray-100 overflow-hidden my-auto text-left">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-100">
              {isJustAccepted ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Order Accepted • Navigation Ready</span>
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4" />
                  <span>Pickup &amp; Delivery Route • Task #{pickup.id}</span>
                </>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">
              {pickup.donation_title} ({pickup.quantity} {pickup.unit})
            </h2>
            {pickup.pickup_deadline && (
              <p className="text-xs text-emerald-50 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Pickup Deadline:{' '}
                {new Date(pickup.pickup_deadline).toLocaleString([], {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition shrink-0"
            aria-label="Close navigation modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Map Target Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => setSelectedStop('pickup')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeStop === 'pickup'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                1. Pickup Map (Donor)
              </button>
              <button
                type="button"
                onClick={() => setSelectedStop('delivery')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeStop === 'delivery'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                2. Delivery Map (NGO)
              </button>
            </div>

            <a
              href={fullRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold rounded-xl transition inline-flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              Open Full Route in Google Maps
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>

          {/* Embedded Google Map */}
          <div className="rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 shadow-inner">
            <iframe
              key={currentMapAddress}
              title={activeStop === 'pickup' ? 'Donor Pickup Map' : 'NGO Delivery Map'}
              src={buildMapsEmbedUrl(currentMapAddress)}
              className="w-full h-64 sm:h-72 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          {/* Address Cards: 1. Donor Pickup & 2. NGO Delivery */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pickup Card */}
            <div
              className={`rounded-2xl p-4 border transition space-y-3 ${
                activeStop === 'pickup'
                  ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  1. Pickup Address (Donor)
                </span>
                {pickup.status === 'ASSIGNED' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    Next Stop
                  </span>
                )}
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold text-gray-900 text-sm">{pickup.donor_username}</p>
                <p className="text-gray-700 leading-relaxed">{pickupAddress}</p>
                {pickup.donor_phone && (
                  <a
                    href={`tel:${pickup.donor_phone}`}
                    className="inline-flex items-center gap-1.5 text-emerald-700 font-bold hover:underline pt-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {pickup.donor_phone}
                  </a>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildMapsDirectionsUrl(pickupAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition inline-flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Navigate
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy('pickup', pickupAddress)}
                  className="py-2 px-3 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-xl transition inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'pickup' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Delivery Card */}
            <div
              className={`rounded-2xl p-4 border transition space-y-3 ${
                activeStop === 'delivery'
                  ? 'bg-blue-50/70 border-blue-300 ring-2 ring-blue-500/20'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-blue-800">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  2. Delivery Address (NGO)
                </span>
                {pickup.status === 'IN_TRANSIT' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                    Next Stop
                  </span>
                )}
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold text-gray-900 text-sm">
                  {pickup.receiver_org_name || pickup.receiver_username}
                </p>
                <p className="text-gray-700 leading-relaxed">{deliveryAddress}</p>
                {pickup.receiver_phone && (
                  <a
                    href={`tel:${pickup.receiver_phone}`}
                    className="inline-flex items-center gap-1.5 text-blue-700 font-bold hover:underline pt-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {pickup.receiver_phone}
                  </a>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildMapsDirectionsUrl(deliveryAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition inline-flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Navigate
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy('delivery', deliveryAddress)}
                  className="py-2 px-3 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-xl transition inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'delivery' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {pickup.status === 'ASSIGNED'
                  ? 'Collect the food at the Donor address and get the 6-digit OTP.'
                  : 'Food collected! Deliver safely to the NGO address.'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {pickup.status === 'ASSIGNED' && onEnterOtp && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEnterOtp(pickup);
                  }}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4" />
                  Enter Donor OTP
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
