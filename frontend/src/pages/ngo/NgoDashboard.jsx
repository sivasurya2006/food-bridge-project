import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import StatsCard from '../../components/StatsCard';
import ReportUserModal from '../../components/ReportUserModal';
import {
  LayoutDashboard, Utensils, PlusCircle, Inbox, Truck,
  CheckCircle2, Clock, Users, BarChart3, Bell, Building2,
  LogOut, Search, Filter, MapPin, AlertCircle, Sparkles,
  Phone, Mail, Check, ShieldCheck, RefreshCw, AlertTriangle,
  FileText, Calendar, ArrowRight, Eye, ChevronRight, Award
} from 'lucide-react';

export default function NgoDashboard({ defaultTab = 'dashboard' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, refreshUser, logout } = useAuth();

  // Tab synchronization from URL query param or defaultTab
  const queryTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(queryTab || defaultTab || 'dashboard');

  useEffect(() => {
    if (queryTab) {
      setActiveTab(queryTab);
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [queryTab, defaultTab]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    const targetPath = tabId === 'dashboard' ? '/ngo/dashboard' : `/ngo/${tabId}`;
    navigate(targetPath);
  };

  // Main Data States
  const [availableDonations, setAvailableDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [allDeliveries, setAllDeliveries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Pre-selected donation for "Request Food" tab
  const [preselectedDonation, setPreselectedDonation] = useState(null);

  // Interaction feedback states
  const [actionLoading, setActionLoading] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  // Safety Incident & User Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTargetUser, setReportTargetUser] = useState(null);
  const [reportDonation, setReportDonation] = useState(null);
  const [reportContextTitle, setReportContextTitle] = useState('');

  const openReportModal = ({ user: targetUser, donation, contextTitle }) => {
    setReportTargetUser(targetUser);
    setReportDonation(donation);
    setReportContextTitle(contextTitle || 'Safety Incident Report');
    setReportModalOpen(true);
  };

  // Search & Filter States
  const [findSearch, setFindSearch] = useState('');
  const [findCategory, setFindCategory] = useState('ALL');
  const [findMealTiming, setFindMealTiming] = useState('ALL');
  const [requestFilter, setRequestFilter] = useState('ALL');
  const [requestSearch, setRequestSearch] = useState('');
  const [deliveryFilter, setDeliveryFilter] = useState('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [historyCategory, setHistoryCategory] = useState('ALL');
  const [notifFilter, setNotifFilter] = useState('ALL');

  // Beneficiary Distribution Local State (Persisted)
  const [distributions, setDistributions] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbridge_ngo_distributions');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [
      {
        id: 1,
        center_name: 'Anbagam Children Shelter',
        target_group: 'Orphanage Children & Caretakers',
        servings: 60,
        source_donation: '50 Packs of South Indian Veg Meals',
        date: '2026-10-18',
        time: '13:30',
        coordinator: 'R. Rajesh',
        notes: 'Meals served hot to 60 children and staff members.'
      },
      {
        id: 2,
        center_name: 'Karunai Elderly Daycare Home',
        target_group: 'Senior Citizens',
        servings: 45,
        source_donation: 'Fresh Bread Buns & Vegetable Rice',
        date: '2026-10-19',
        time: '19:45',
        coordinator: 'M. Sangeetha',
        notes: 'Warm dinner distribution completed smoothly.'
      }
    ];
  });

  const saveDistributions = (newList) => {
    setDistributions(newList);
    try {
      localStorage.setItem('foodbridge_ngo_distributions', JSON.stringify(newList));
    } catch (e) {
      console.error("Storage error:", e);
    }
  };

  // Load all NGO platform data
  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [donRes, reqRes, delRes, notifRes, sumRes] = await Promise.allSettled([
        api.getDonations(),
        api.getMyRequests(),
        api.getNgoActiveDeliveries(),
        api.getNotifications(),
        api.getAnalyticsSummary(),
      ]);

      if (donRes.status === 'fulfilled' && donRes.value?.data) {
        const list = Array.isArray(donRes.value.data) ? donRes.value.data : (donRes.value.data.results || []);
        setAvailableDonations(list);
      }

      if (reqRes.status === 'fulfilled' && reqRes.value?.data) {
        const list = Array.isArray(reqRes.value.data) ? reqRes.value.data : (reqRes.value.data.results || []);
        setMyRequests(list);
      }

      if (delRes.status === 'fulfilled' && delRes.value?.data) {
        const list = Array.isArray(delRes.value.data) ? delRes.value.data : (delRes.value.data.results || []);
        setActiveDeliveries(list);
        setAllDeliveries(list);
      }

      if (notifRes.status === 'fulfilled' && notifRes.value?.data) {
        const list = Array.isArray(notifRes.value.data) ? notifRes.value.data : (notifRes.value.data.results || []);
        setNotifications(list);
      }

      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setAnalyticsSummary(sumRes.value.data);
      }
    } catch (err) {
      console.error("NGO dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showFeedback = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage(null), 5000);
  };

  // Cancel eligible pending request
  const handleCancelRequest = async (requestId) => {
    if (!window.confirm("Are you sure you want to cancel this pending food request? The reserved quantity will be released back to the donor.")) return;
    setActionLoading(`cancel-req-${requestId}`);
    try {
      await api.cancelRequest(requestId);
      showFeedback('info', 'Your request has been cancelled and the held food servings were released.');
      await loadData(true);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || "Failed to cancel request.");
    } finally {
      setActionLoading(null);
    }
  };

  // Confirm Delivery Receipt
  const handleConfirmReceipt = async (pickupId, verificationData = {}) => {
    setActionLoading(`confirm-${pickupId}`);
    try {
      await api.confirmNgoReceipt(pickupId);
      showFeedback('success', 'Food delivery receipt confirmed successfully! Meals are now verified for community distribution.');
      await loadData(true);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || "Failed to confirm food receipt.");
    } finally {
      setActionLoading(null);
    }
  };

  // Mark all notifications read
  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showFeedback('success', 'All notifications marked as read.');
    } catch (err) {
      showFeedback('error', 'Failed to mark notifications read.');
    }
  };

  // Navigate to Request Tab with pre-selected donation
  const handleStartRequest = (donation) => {
    setPreselectedDonation(donation);
    switchTab('request');
  };

  // ----------------------------------------------------
  // Calculated Metrics for NGO
  // ----------------------------------------------------
  const openAvailableDonations = availableDonations.filter((d) => d.status === 'AVAILABLE' && !d.is_expired && d.available_quantity > 0);
  const pendingRequests = myRequests.filter((r) => r.status === 'PENDING');
  const approvedRequests = myRequests.filter((r) => r.status === 'APPROVED');
  const completedRequests = myRequests.filter((r) => r.status === 'COMPLETED');
  const inTransitDeliveries = activeDeliveries.filter((d) => ['IN_TRANSIT', 'ASSIGNED'].includes(d.status));
  const deliveredReceipts = myRequests.filter((r) => r.status === 'COMPLETED');

  const totalServingsDistributed = distributions.reduce((sum, d) => sum + (Number(d.servings) || 0), 0);
  const totalFoodRescuedServings = completedRequests.reduce((sum, r) => sum + (Number(r.requested_quantity) || 0), 0);

  const orgName = user?.org_profile?.organisation_name || user?.first_name || user?.username || 'NGO Receiver';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // =========================================================================
  // TAB 2: FIND FOOD DONATIONS (Core Feature)
  // =========================================================================
  const FindDonationsTab = () => {
    const filtered = openAvailableDonations.filter((d) => {
      if (findCategory !== 'ALL' && d.category !== findCategory) return false;
      if (findMealTiming !== 'ALL' && d.food_type !== findMealTiming) return false;
      if (findSearch.trim()) {
        const q = findSearch.toLowerCase();
        return (
          (d.title || '').toLowerCase().includes(q) ||
          (d.donor_name || d.donor_username || '').toLowerCase().includes(q) ||
          (d.category || '').toLowerCase().includes(q) ||
          (d.city || '').toLowerCase().includes(q) ||
          (d.pickup_location || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 mb-1">
            <Utensils className="w-4 h-4" />
            <span>Core Feature</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Find Food Donations</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Browse available surplus food listings from restaurants, hotels, bakeries, supermarkets and individuals.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={findSearch}
                onChange={(e) => setFindSearch(e.target.value)}
                placeholder="Search by food name, donor, cuisine or location..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={findCategory}
                onChange={(e) => setFindCategory(e.target.value)}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Categories</option>
                <option value="Cooked Meals">Cooked Meals</option>
                <option value="Bakery & Bread">Bakery &amp; Bread</option>
                <option value="Fresh Produce">Fresh Produce</option>
                <option value="Packaged Food">Packaged &amp; Canned</option>
                <option value="Dairy & Milk">Dairy &amp; Milk</option>
                <option value="Beverages">Beverages</option>
                <option value="Other">Other Food</option>
              </select>

              <select
                value={findMealTiming}
                onChange={(e) => setFindMealTiming(e.target.value)}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Meal Timings</option>
                <option value="Morning / Breakfast">Morning / Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Evening / Snacks">Evening / Snacks</option>
                <option value="Night / Dinner">Night / Dinner</option>
              </select>
            </div>
          </div>
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-3">
            <Utensils className="w-10 h-10 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-gray-800">No matching food donations found</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              There are currently no active listings matching your filters. Try clearing your search or category filters.
            </p>
            <button
              onClick={() => { setFindSearch(''); setFindCategory('ALL'); setFindMealTiming('ALL'); }}
              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((d) => {
              const deadline = new Date(d.pickup_deadline);
              const isUrgent = (deadline - new Date()) / (1000 * 3600) < 4;
              return (
                <div key={d.id} className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs hover:shadow-md transition-all flex flex-col group">
                  <div className="relative h-44 bg-gray-100 overflow-hidden">
                    <img
                      src={d.image || d.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
                      alt={d.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    
                    {/* Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-gray-800 shadow-xs">
                        {d.category}
                      </span>
                      {d.food_type && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/85 backdrop-blur-md text-white shadow-xs">
                          {d.food_type}
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                      <span className="font-bold flex items-center gap-1">
                        <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                        {d.available_quantity} / {d.quantity} {d.unit} left
                      </span>
                      <span className="bg-black/50 px-2 py-0.5 rounded text-[11px] backdrop-blur-xs font-semibold">
                        ~{d.estimated_servings} servings
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-extrabold text-base text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {d.title}
                      </h3>
                      <p className="text-xs text-blue-700 font-semibold mt-0.5">
                        By {d.donor_name || d.donor_username}
                      </p>
                      {d.description && (
                        <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                          {d.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 pt-3 border-t border-gray-100 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{d.city} • {d.pickup_location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className={`w-3.5 h-3.5 shrink-0 ${isUrgent ? 'text-rose-500' : 'text-amber-500'}`} />
                        <span className={isUrgent ? 'font-bold text-rose-600' : ''}>
                          Pickup Deadline: {deadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, {deadline.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartRequest(d)}
                        className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-blue-600/25 transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Request This Food</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openReportModal({
                          user: { username: d.donor_username, name: d.donor_name || d.donor_username, role: 'DONOR' },
                          donation: { id: d.id, title: d.title },
                          contextTitle: `Food Donation Listing: ${d.title}`
                        })}
                        className="p-2.5 bg-gray-50 hover:bg-rose-50 text-gray-400 hover:text-rose-600 border border-gray-200 hover:border-rose-200 rounded-xl transition cursor-pointer"
                        title="Report fake or unsafe food listing"
                      >
                        <AlertTriangle className="w-4 h-4 text-rose-500" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // TAB 3: REQUEST FOOD
  // =========================================================================
  const RequestFoodTab = () => {
    const [selectedDonationId, setSelectedDonationId] = useState(preselectedDonation?.id || (openAvailableDonations[0]?.id || ''));
    const [requestedQty, setRequestedQty] = useState(preselectedDonation ? Math.min(20, preselectedDonation.available_quantity) : 20);
    const [servingsNeeded, setServingsNeeded] = useState(preselectedDonation ? Math.min(20, preselectedDonation.available_quantity) : 20);
    const [purpose, setPurpose] = useState('Evening shelter distribution for community beneficiaries');
    const [pickupRequirements, setPickupRequirements] = useState('We will send an authorized volunteer with clean insulated containers.');
    const [submitting, setSubmitting] = useState(false);
    const [reqError, setReqError] = useState('');

    const currentSelected = openAvailableDonations.find((d) => String(d.id) === String(selectedDonationId)) || preselectedDonation;

    const handleDonationSelect = (e) => {
      const id = e.target.value;
      setSelectedDonationId(id);
      const chosen = openAvailableDonations.find((d) => String(d.id) === String(id));
      if (chosen) {
        setRequestedQty(Math.min(chosen.available_quantity, 20));
        setServingsNeeded(Math.min(chosen.available_quantity, 20));
      }
    };

    const handleFormSubmit = async (e) => {
      e.preventDefault();
      setReqError('');

      if (!currentSelected) {
        setReqError('Please choose an available food donation.');
        return;
      }
      if (Number(requestedQty) <= 0) {
        setReqError('Requested quantity must be at least 1.');
        return;
      }
      if (Number(requestedQty) > currentSelected.available_quantity) {
        setReqError(`Requested quantity (${requestedQty}) exceeds available portions (${currentSelected.available_quantity} ${currentSelected.unit}).`);
        return;
      }

      setSubmitting(true);
      try {
        const payload = {
          requested_quantity: Number(requestedQty),
          notes: `${purpose} • Requirements: ${pickupRequirements}`,
        };
        await api.requestDonation(currentSelected.id, payload);
        showFeedback('success', `Request for ${requestedQty} ${currentSelected.unit} of '${currentSelected.title}' submitted to donor!`);
        await loadData(true);
        setPreselectedDonation(null);
        switchTab('requests');
      } catch (err) {
        setReqError(err.response?.data?.error || err.response?.data?.detail || 'Failed to submit food request.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="max-w-3xl bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
            <PlusCircle className="w-4 h-4" />
            <span>Submit Request</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Request Food Donation</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Choose a donation, enter the required quantity, number of servings and pickup requirements, then submit a request.
          </p>
        </div>

        {reqError && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center gap-3 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{reqError}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-6">
          {/* Dropdown Food Selection */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Select Available Food Donation <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedDonationId}
              onChange={handleDonationSelect}
              required
              className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            >
              {openAvailableDonations.length === 0 ? (
                <option value="">No donations currently available for request</option>
              ) : (
                openAvailableDonations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.available_quantity} {d.unit} left • {d.category} • {d.donor_name || d.donor_username})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Selected Donation Overview Card */}
          {currentSelected && (
            <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-24 h-24 rounded-xl overflow-hidden bg-white shrink-0 border border-blue-200">
                <img
                  src={currentSelected.image || currentSelected.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'}
                  alt={currentSelected.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1 text-center sm:text-left flex-1 min-w-0">
                <div className="flex items-center justify-center sm:justify-start gap-1.5">
                  <span className="font-black text-sm text-gray-900">{currentSelected.title}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                    {currentSelected.category}
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  Donor: <strong>{currentSelected.donor_name || currentSelected.donor_username}</strong> • {currentSelected.pickup_location}
                </p>
                <p className="text-xs font-bold text-emerald-700">
                  Available for Request: {currentSelected.available_quantity} {currentSelected.unit} (~{currentSelected.estimated_servings} servings)
                </p>
                <p className="text-[11px] text-amber-700">
                  Pickup Deadline: {new Date(currentSelected.pickup_deadline).toLocaleString()}
                </p>
              </div>
            </div>
          )}

          {/* Quantity & Servings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Required Quantity ({currentSelected?.unit || 'portions'}) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                max={currentSelected?.available_quantity || 1000}
                value={requestedQty}
                onChange={(e) => {
                  setRequestedQty(e.target.value);
                  setServingsNeeded(e.target.value);
                }}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Max available: {currentSelected?.available_quantity || 0} {currentSelected?.unit || 'portions'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Number of Servings Needed <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={servingsNeeded}
                onChange={(e) => setServingsNeeded(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
              <p className="text-[10px] text-gray-400 mt-1">Approximate people who will be fed.</p>
            </div>
          </div>

          {/* Purpose & Target Group */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Distribution Purpose &amp; Beneficiary Target
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Children shelter evening meals, Slum community nutrition distribution"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          {/* Special Pickup Requirements */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Pickup &amp; Transport Requirements
            </label>
            <textarea
              rows="2"
              value={pickupRequirements}
              onChange={(e) => setPickupRequirements(e.target.value)}
              placeholder="e.g. Volunteer vehicle with thermal bags arriving within 45 mins; please keep refrigerated."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => switchTab('find')}
              className="px-5 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !currentSelected}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-600/30 transition flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Food Request</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  };

  // =========================================================================
  // TAB 4: MY REQUESTS
  // =========================================================================
  const MyRequestsTab = () => {
    const filtered = myRequests.filter((r) => {
      if (requestFilter === 'PENDING' && r.status !== 'PENDING') return false;
      if (requestFilter === 'APPROVED' && r.status !== 'APPROVED') return false;
      if (requestFilter === 'COMPLETED' && r.status !== 'COMPLETED') return false;
      if (requestFilter === 'REJECTED' && !['REJECTED', 'CANCELLED'].includes(r.status)) return false;
      if (requestSearch.trim()) {
        const q = requestSearch.toLowerCase();
        return (
          (r.donation_title || '').toLowerCase().includes(q) ||
          (r.donor_username || '').toLowerCase().includes(q) ||
          (r.status || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">My Requests Tracker</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Track pending, approved, rejected and cancelled requests. Cancel eligible pending requests if needed.
            </p>
          </div>
          <button
            onClick={() => switchTab('find')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" /> New Food Request
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl overflow-x-auto w-full sm:w-auto">
            {['ALL', 'PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setRequestFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  requestFilter === st
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {st === 'ALL' ? 'All Requests' : st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={requestSearch}
              onChange={(e) => setRequestSearch(e.target.value)}
              placeholder="Search request..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Requests Table */}
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Inbox className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-xs text-gray-500">No requests found matching your filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] font-bold text-gray-400 uppercase bg-slate-50/70 border-b border-gray-100">
                  <tr>
                    <th className="py-3 px-4">Donation Listing</th>
                    <th className="py-3 px-4">Requested Quantity</th>
                    <th className="py-3 px-4">Donor Contact</th>
                    <th className="py-3 px-4">Status &amp; Verification</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {filtered.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900">{req.donation_title}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          {req.notes || 'No special requirements noted'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-blue-700">
                        {req.requested_quantity} {req.donation_unit}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-800">{req.donor_username}</div>
                        <div className="text-[11px] text-gray-400">
                          {new Date(req.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          req.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                          req.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                          req.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                          req.status === 'CANCELLED' ? 'bg-gray-100 text-gray-700' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {req.status === 'PENDING' ? '⏳ Awaiting Donor' :
                           req.status === 'APPROVED' ? '✓ Approved' :
                           req.status === 'COMPLETED' ? '★ Delivered' :
                           req.status === 'CANCELLED' ? 'Cancelled' : 'Declined'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {req.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleCancelRequest(req.id)}
                              disabled={actionLoading === `cancel-req-${req.id}`}
                              className="px-3 py-1 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold rounded-lg transition cursor-pointer"
                            >
                              {actionLoading === `cancel-req-${req.id}` ? 'Cancelling...' : 'Cancel Request'}
                            </button>
                          )}
                          {req.status === 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => switchTab('deliveries')}
                              className="px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-lg transition cursor-pointer"
                            >
                              Track Delivery →
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openReportModal({
                              user: { username: req.donor_username, role: 'DONOR' },
                              donation: { id: req.donation, title: req.donation_title },
                              contextTitle: `Food Request #${req.id} - ${req.donation_title}`
                            })}
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Report donor or listing issue to admin"
                          >
                            <AlertTriangle className="w-4 h-4 text-rose-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 5: TRACK DELIVERIES
  // =========================================================================
  const TrackDeliveriesTab = () => {
    const filtered = activeDeliveries.filter((p) => {
      if (deliveryFilter === 'IN_TRANSIT' && p.status !== 'IN_TRANSIT') return false;
      if (deliveryFilter === 'ASSIGNED' && p.status !== 'ASSIGNED') return false;
      return true;
    });

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Track Live Deliveries</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            View assigned volunteer, pickup progress, estimated or reported delivery details, and delivery status.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl w-fit">
          {['ALL', 'IN_TRANSIT', 'ASSIGNED'].map((st) => (
            <button
              key={st}
              onClick={() => setDeliveryFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                deliveryFilter === st ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {st === 'ALL' ? 'All Deliveries' : st === 'IN_TRANSIT' ? '🚚 In Transit' : 'Volunteer Assigned'}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-2">
            <Truck className="w-10 h-10 text-gray-300 mx-auto" />
            <h4 className="font-bold text-gray-700">No active deliveries at the moment</h4>
            <p className="text-xs text-gray-400">
              When a donor approves a food request, an automated volunteer pickup task will appear here with live tracking.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((p) => (
              <div key={p.id} className="bg-white rounded-3xl border border-gray-200/80 p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                      #{p.id}
                    </span>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900">{p.donation_title}</h4>
                      <p className="text-[11px] text-gray-400">{p.donation_category}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    p.status === 'IN_TRANSIT' ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {p.status === 'IN_TRANSIT' ? '🚚 In Transit to NGO' : 'Volunteer Assigned'}
                  </span>
                </div>

                {/* Live Steps Pipeline */}
                <div className="space-y-3">
                  <div className="flex items-start gap-3 text-xs">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">Donor Approval</p>
                      <p className="text-gray-400 text-[11px]">Donor {p.donor_username} accepted request</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className={`w-5 h-5 rounded-full font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                      p.volunteer ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {p.volunteer ? '✓' : '•'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">
                        {p.volunteer ? `Volunteer Assigned: ${p.volunteer_username}` : 'Assigning Nearby Volunteer'}
                      </p>
                      <p className="text-gray-400 text-[11px]">
                        Vehicle: {p.vehicle_type || 'Eco Transport'} • {p.volunteer_phone || 'Contact via app'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className={`w-5 h-5 rounded-full font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                      p.status === 'IN_TRANSIT' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                    }`}>
                      {p.status === 'IN_TRANSIT' ? '✓' : '•'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">Picked Up from Donor Bay</p>
                      <p className="text-gray-400 text-[11px]">{p.pickup_location}</p>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Quantity:</span>
                    <strong className="text-gray-900">{p.quantity} {p.unit}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Destination:</span>
                    <strong className="text-gray-900">{orgName} Hub</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchTab('receipts')}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Go to Confirm Receipt</span>
                </button>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => openReportModal({
                      user: p.volunteer ? { username: p.volunteer_username, role: 'VOLUNTEER' } : { username: p.donor_username, role: 'DONOR' },
                      donation: { id: p.donation_request_id, title: p.donation_title },
                      contextTitle: `Active Delivery #${p.id} - ${p.donation_title}`
                    })}
                    className="text-[11px] font-bold text-gray-400 hover:text-rose-600 flex items-center gap-1 transition cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Report Delivery Issue</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // TAB 6: CONFIRM FOOD RECEIPT (Core Feature)
  // =========================================================================
  const ConfirmReceiptTab = () => {
    const [conditionMap, setConditionMap] = useState({});
    const [issueNotes, setIssueNotes] = useState({});

    const handleConfirm = async (pickupId) => {
      const condition = conditionMap[pickupId] || 'Excellent / Fresh';
      const notes = issueNotes[pickupId] || '';
      await handleConfirmReceipt(pickupId, { condition, notes });
    };

    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Core Feature</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Confirm Food Receipt</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Verify delivered quantity and food condition, then confirm receipt. Report missing quantity or delivery issues when necessary.
          </p>
        </div>

        {/* Deliveries awaiting confirmation */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider">
            Deliveries Awaiting Confirmation ({activeDeliveries.length})
          </h3>

          {activeDeliveries.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-gray-100 text-xs text-gray-400">
              No pending deliveries awaiting receipt confirmation at this time.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeDeliveries.map((p) => (
                <div key={p.id} className="bg-white rounded-3xl border-2 border-emerald-300 p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base text-gray-900">{p.donation_title}</h4>
                      <p className="text-xs text-emerald-700 font-semibold">
                        {p.quantity} {p.unit} ({p.donation_category})
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      Awaiting Verification
                    </span>
                  </div>

                  <div className="text-xs text-gray-600 space-y-1 pt-1 border-t border-gray-100">
                    <p><strong>Delivered By:</strong> {p.volunteer_username || 'Volunteer Driver'}</p>
                    <p><strong>From Donor:</strong> {p.donor_username} ({p.pickup_location})</p>
                  </div>

                  {/* Quality & Condition Check */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <label className="block text-[11px] font-bold text-gray-700 uppercase">
                      Inspect Food Condition *
                    </label>
                    <select
                      value={conditionMap[p.id] || 'Excellent / Fresh & Safe'}
                      onChange={(e) => setConditionMap({ ...conditionMap, [p.id]: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Excellent / Fresh & Safe">🟢 Excellent / Fresh &amp; Hygienic</option>
                      <option value="Good / Consumable">🟡 Good / Consumable Condition</option>
                      <option value="Partial Spoilage / Temperature Issue">🔴 Partial Spoilage / Temperature Issue</option>
                    </select>

                    <input
                      type="text"
                      placeholder="Optional notes: container condition, quantity match, etc."
                      value={issueNotes[p.id] || ''}
                      onChange={(e) => setIssueNotes({ ...issueNotes, [p.id]: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleConfirm(p.id)}
                      disabled={actionLoading === `confirm-${p.id}`}
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm shadow-emerald-600/30 transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {actionLoading === `confirm-${p.id}` ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Confirming Receipt...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirm Food Receipt &amp; Accept</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openReportModal({
                        user: { username: p.donor_username, role: 'DONOR' },
                        donation: { id: p.donation_request_id, title: p.donation_title },
                        contextTitle: `Delivery Receipt Concern: ${p.donation_title}`
                      })}
                      className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                      title="Report food condition, spoilage, or missing quantity to admin"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Report Issue</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Previously Confirmed Section */}
        <div className="pt-6 border-t border-gray-200 space-y-3">
          <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider">
            Previously Confirmed Deliveries ({completedRequests.length})
          </h3>
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
            {completedRequests.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                No confirmed delivery receipts recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {completedRequests.slice(0, 5).map((r) => (
                  <div key={r.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <h5 className="font-bold text-gray-900">{r.donation_title}</h5>
                      <p className="text-gray-400 text-[11px]">
                        Received: {r.requested_quantity} {r.donation_unit} • Donor: {r.donor_username}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      ✓ Confirmed &amp; Distributed
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 7: DONATION HISTORY
  // =========================================================================
  const DonationHistoryTab = () => {
    const historyList = myRequests.filter((r) => r.status === 'COMPLETED');
    const filtered = historyList.filter((r) => {
      if (historyCategory !== 'ALL' && r.donation_category !== historyCategory) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        return (
          (r.donation_title || '').toLowerCase().includes(q) ||
          (r.donor_username || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Donation History</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Review previously received food, quantities, donors and completed deliveries.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search history..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Clock className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-xs text-gray-500">No completed donation records match your search.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] font-bold text-gray-400 uppercase bg-slate-50/70 border-b border-gray-100">
                  <tr>
                    <th className="py-3 px-4">Food Item</th>
                    <th className="py-3 px-4">Quantity Received</th>
                    <th className="py-3 px-4">Donor Partner</th>
                    <th className="py-3 px-4">Completion Date</th>
                    <th className="py-3 px-4">Receipt Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900">{item.donation_title}</div>
                        <div className="text-[11px] text-gray-400">{item.donation_category}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-blue-700">
                        {item.requested_quantity} {item.donation_unit}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800">
                        {item.donor_username}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500">
                        {new Date(item.reviewed_at || item.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          ✓ Completed &amp; Verified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 8: BENEFICIARY DISTRIBUTION
  // =========================================================================
  const BeneficiaryDistributionTab = () => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [distForm, setDistForm] = useState({
      center_name: '',
      target_group: 'Orphanage Children',
      servings: 30,
      source_donation: '',
      date: new Date().toISOString().slice(0, 10),
      time: '13:00',
      coordinator: user?.first_name || 'Coordinator',
      notes: 'Food verified fresh and safely distributed.',
    });

    const handleLogDistribution = (e) => {
      e.preventDefault();
      if (!distForm.center_name.trim()) return;

      const newEntry = {
        id: Date.now(),
        ...distForm,
        servings: Number(distForm.servings)
      };

      saveDistributions([newEntry, ...distributions]);
      setShowAddForm(false);
      showFeedback('success', `Distribution of ${distForm.servings} servings at '${distForm.center_name}' recorded successfully!`);
      setDistForm({
        center_name: '',
        target_group: 'Orphanage Children',
        servings: 30,
        source_donation: '',
        date: new Date().toISOString().slice(0, 10),
        time: '13:00',
        coordinator: user?.first_name || 'Coordinator',
        notes: 'Food verified fresh and safely distributed.',
      });
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Beneficiary Distribution</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Record food distribution, servings distributed and distribution dates. (Managed directly by your NGO team).
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{showAddForm ? 'Cancel Logging' : '+ Log Distribution Drive'}</span>
          </button>
        </div>

        {/* Quick KPI stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-[11px] font-bold text-gray-400 uppercase">Total Servings Distributed</span>
            <div className="text-2xl font-black text-emerald-800 mt-1">{totalServingsDistributed}</div>
            <span className="text-[10px] text-gray-400">People nourished</span>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-[11px] font-bold text-gray-400 uppercase">Distribution Drives</span>
            <div className="text-2xl font-black text-blue-800 mt-1">{distributions.length}</div>
            <span className="text-[10px] text-gray-400">Logged activities</span>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-[11px] font-bold text-gray-400 uppercase">Beneficiary Reach</span>
            <div className="text-2xl font-black text-purple-800 mt-1">100%</div>
            <span className="text-[10px] text-gray-400">Zero food wasted at NGO hub</span>
          </div>
        </div>

        {/* Add Distribution Form */}
        {showAddForm && (
          <div className="bg-white rounded-3xl border-2 border-emerald-300 p-6 space-y-4 shadow-sm animate-fadeIn">
            <h3 className="font-extrabold text-sm text-gray-900 uppercase">Record Food Distribution Drive</h3>
            <form onSubmit={handleLogDistribution} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Center / Shelter / Community Name *
                </label>
                <input
                  type="text"
                  required
                  value={distForm.center_name}
                  onChange={(e) => setDistForm({ ...distForm, center_name: e.target.value })}
                  placeholder="e.g. Anbagam Children Home, Railway Station Shelter"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Target Beneficiary Group *
                </label>
                <select
                  value={distForm.target_group}
                  onChange={(e) => setDistForm({ ...distForm, target_group: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                >
                  <option value="Orphanage Children">Orphanage Children</option>
                  <option value="Senior Citizens / Elderly Home">Senior Citizens / Elderly Home</option>
                  <option value="Daily Wage Workers">Daily Wage Workers</option>
                  <option value="Homeless & Night Shelter">Homeless &amp; Night Shelter</option>
                  <option value="Slum Community Families">Slum Community Families</option>
                  <option value="Hospital Attendants">Hospital Attendants</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Servings Distributed (People Fed) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={distForm.servings}
                  onChange={(e) => setDistForm({ ...distForm, servings: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Distribution Date &amp; Time *
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={distForm.date}
                    onChange={(e) => setDistForm({ ...distForm, date: e.target.value })}
                    className="w-2/3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    type="time"
                    required
                    value={distForm.time}
                    onChange={(e) => setDistForm({ ...distForm, time: e.target.value })}
                    className="w-1/3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Distribution Coordinator Name
                </label>
                <input
                  type="text"
                  value={distForm.coordinator}
                  onChange={(e) => setDistForm({ ...distForm, coordinator: e.target.value })}
                  placeholder="Officer or volunteer who supervised the distribution"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Save Distribution Drive
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Distribution Records Table */}
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50/70 border-b border-gray-100 font-bold text-xs text-gray-700">
            Recorded Beneficiary Drives Log
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] font-bold text-gray-400 uppercase border-b border-gray-100">
                <tr>
                  <th className="py-3 px-4">Center / Shelter</th>
                  <th className="py-3 px-4">Target Group</th>
                  <th className="py-3 px-4">Servings</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Coordinator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900">{d.center_name}</div>
                      <div className="text-[11px] text-gray-400">{d.notes}</div>
                    </td>
                    <td className="py-3.5 px-4 text-purple-700 font-semibold">
                      {d.target_group}
                    </td>
                    <td className="py-3.5 px-4 font-black text-emerald-800">
                      {d.servings} meals
                    </td>
                    <td className="py-3.5 px-4 text-gray-500">
                      {d.date} at {d.time}
                    </td>
                    <td className="py-3.5 px-4 text-gray-700">
                      {d.coordinator}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 9: IMPACT & ANALYTICS
  // =========================================================================
  const ImpactAnalyticsTab = () => {
    const totalRescuedKg = Math.round(totalFoodRescuedServings * 0.45);
    const co2Avoided = Math.round(totalFoodRescuedServings * 2.5);

    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Impact &amp; Analytics</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Total food received, servings distributed, completed requests and monthly impact statistics.
          </p>
        </div>

        {/* High-level KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-6 bg-gradient-to-tr from-blue-600 to-indigo-700 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-blue-100 uppercase tracking-wider">Total Food Received</span>
            <div className="text-3xl font-black tracking-tight">{totalFoodRescuedServings}</div>
            <p className="text-[11px] text-blue-100 font-medium">Servings / Portions Rescued</p>
          </div>

          <div className="p-6 bg-gradient-to-tr from-emerald-600 to-teal-700 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">People Fed</span>
            <div className="text-3xl font-black tracking-tight">{totalServingsDistributed}</div>
            <p className="text-[11px] text-emerald-100 font-medium">Community meals distributed</p>
          </div>

          <div className="p-6 bg-gradient-to-tr from-amber-500 to-orange-600 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-amber-100 uppercase tracking-wider">Completed Rescues</span>
            <div className="text-3xl font-black tracking-tight">{completedRequests.length}</div>
            <p className="text-[11px] text-amber-100 font-medium">Verified completed pickups</p>
          </div>

          <div className="p-6 bg-gradient-to-tr from-purple-600 to-pink-600 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-purple-100 uppercase tracking-wider">CO2 Emissions Saved</span>
            <div className="text-3xl font-black tracking-tight">{co2Avoided} kg</div>
            <p className="text-[11px] text-purple-100 font-medium">Landfill emissions averted</p>
          </div>
        </div>

        {/* Visual Category & Trends Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900">Food Type Distribution Received</h3>
            <div className="space-y-3">
              {[
                { name: 'Cooked Meals / Fresh Curries & Rice', pct: 65, color: 'bg-emerald-500' },
                { name: 'Bakery & Bread / Buns', pct: 15, color: 'bg-amber-500' },
                { name: 'Fresh Produce / Veggies & Fruits', pct: 12, color: 'bg-teal-500' },
                { name: 'Packaged & Dairy Essentials', pct: 8, color: 'bg-blue-500' },
              ].map((c) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-700">
                    <span>{c.name}</span>
                    <span>{c.pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${c.color} rounded-full`} style={{ width: `${c.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900">Top Food Donor Collaborations</h3>
            <div className="space-y-3">
              {[
                { name: 'Grand Palace Banquet & Restaurant', count: '14 Donations', servings: '320 Servings' },
                { name: 'City Central Supermarket', count: '8 Donations', servings: '180 Servings' },
                { name: 'Golden Crust Bakery Hub', count: '6 Donations', servings: '140 Servings' },
                { name: 'Community Wedding Caterers', count: '4 Donations', servings: '95 Servings' },
              ].map((d, i) => (
                <div key={d.name} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-[10px]">
                      #{i + 1}
                    </span>
                    <span className="font-bold text-gray-900">{d.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700 block">{d.servings}</span>
                    <span className="text-[10px] text-gray-400">{d.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 10: NOTIFICATIONS
  // =========================================================================
  const NotificationsTab = () => {
    const filtered = notifications.filter((n) => {
      if (notifFilter === 'UNREAD') return !n.is_read;
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">NGO Notifications</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Donor request decisions, volunteer assignment updates, delivery notifications and deadline alerts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setNotifFilter(notifFilter === 'ALL' ? 'UNREAD' : 'ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                notifFilter === 'UNREAD' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white border-gray-200 text-gray-700'
              }`}
            >
              {notifFilter === 'UNREAD' ? 'Showing Unread' : 'Filter Unread'}
            </button>
            <button
              onClick={handleMarkAllNotificationsRead}
              className="px-4 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition"
            >
              Mark All Read
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-xs text-gray-400">
              No notifications to display.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className={`p-4 sm:p-5 flex items-start gap-4 transition ${
                  !n.is_read ? 'bg-blue-50/40' : 'hover:bg-gray-50/50'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                  n.notification_type === 'success' ? 'bg-emerald-100 text-emerald-800' :
                  n.notification_type === 'warning' ? 'bg-amber-100 text-amber-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs text-gray-900">{n.title}</h4>
                    <span className="text-[10px] text-gray-400">
                      {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{n.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 11: NGO PROFILE
  // =========================================================================
  const NgoProfileTab = () => {
    const [profileForm, setProfileForm] = useState({
      organisation_name: user?.org_profile?.organisation_name || 'Hope Foundation Trust',
      reg_number: user?.org_profile?.reg_number || 'NGO/TN/2021/008492',
      contact_person: user?.org_profile?.contact_person || user?.first_name || 'Rajagurushri',
      email: user?.email || 'hope.foundation@foodbridge.org',
      phone: user?.phone || '+91 98402 12345',
      address: user?.org_profile?.address || '12 Gandhi Road, T. Nagar',
      city: user?.org_profile?.city || user?.city || 'Chennai',
      pincode: user?.org_profile?.pincode || user?.pincode || '600017',
      current_password: '',
      new_password: '',
      confirm_password: '',
    });

    const [saving, setSaving] = useState(false);

    const handleSaveProfile = async (e) => {
      e.preventDefault();
      if (profileForm.new_password && profileForm.new_password !== profileForm.confirm_password) {
        showFeedback('error', 'New passwords do not match.');
        return;
      }

      setSaving(true);
      try {
        const payload = {
          organisation_name: profileForm.organisation_name,
          reg_number: profileForm.reg_number,
          contact_person: profileForm.contact_person,
          email: profileForm.email,
          phone: profileForm.phone,
          address: profileForm.address,
          city: profileForm.city,
          pincode: profileForm.pincode,
        };

        if (profileForm.new_password) {
          payload.current_password = profileForm.current_password;
          payload.new_password = profileForm.new_password;
        }

        await api.updateMe(payload);
        await refreshUser();
        showFeedback('success', 'NGO Organization Profile updated successfully!');
        setProfileForm((prev) => ({
          ...prev,
          current_password: '',
          new_password: '',
          confirm_password: '',
        }));
      } catch (err) {
        showFeedback('error', err.response?.data?.error || 'Failed to update organization profile.');
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="max-w-3xl bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
            <Building2 className="w-4 h-4" />
            <span>Organization Settings</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">NGO Profile &amp; Verification</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Organization name, registration details, address, contact information, service area and verification status.
          </p>
        </div>

        {/* Verification Status Card */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-emerald-950">Verified Partner Organization</h4>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                Active ✓
              </span>
            </div>
            <p className="text-xs text-emerald-800 mt-0.5">
              Authorized to request surplus cooked food, fresh produce, and assign volunteer dispatch.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Organisation Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={profileForm.organisation_name}
                onChange={(e) => setProfileForm({ ...profileForm, organisation_name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Registration / 80G / NGO Darpan Number
              </label>
              <input
                type="text"
                value={profileForm.reg_number}
                onChange={(e) => setProfileForm({ ...profileForm, reg_number: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Contact Person</label>
              <input
                type="text"
                value={profileForm.contact_person}
                onChange={(e) => setProfileForm({ ...profileForm, contact_person: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Phone Number</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Hub / Dispatch Address</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">City &amp; Pincode</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  placeholder="City"
                  className="w-2/3 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold"
                />
                <input
                  type="text"
                  value={profileForm.pincode}
                  onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                  placeholder="Pin"
                  className="w-1/3 px-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-center"
                />
              </div>
            </div>
          </div>

          {/* Password update section */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-gray-400">Change Password (Optional)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={profileForm.current_password}
                  onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">New Password</label>
                <input
                  type="password"
                  value={profileForm.new_password}
                  onChange={(e) => setProfileForm({ ...profileForm, new_password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={profileForm.confirm_password}
                  onChange={(e) => setProfileForm({ ...profileForm, confirm_password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-2"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  // =========================================================================
  // TAB 1: DASHBOARD / OVERVIEW
  // =========================================================================
  const DashboardOverviewTab = () => {
    return (
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
              <Building2 className="w-4 h-4" />
              <span>NGO / Receiver Portal</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                ✓ Verified Partner
              </span>
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">
              {getGreeting()}, {orgName}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Let's connect surplus edible meals to shelters and communities in need.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchTab('find')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-blue-600/25 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Utensils className="w-4 h-4" />
              <span>Find Food Donations</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('receipts')}
              className="px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Confirm Deliveries</span>
            </button>
          </div>
        </div>

        {/* EXACT 5 STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatsCard
            icon={Utensils}
            title="Available Food"
            value={openAvailableDonations.length}
            subtitle="Ready for request"
            color="emerald"
          />
          <StatsCard
            icon={Clock}
            title="Pending Requests"
            value={pendingRequests.length}
            subtitle="Awaiting donor review"
            color="amber"
          />
          <StatsCard
            icon={CheckCircle2}
            title="Approved Requests"
            value={approvedRequests.length}
            subtitle="Accepted by donors"
            color="blue"
          />
          <StatsCard
            icon={Truck}
            title="Active Deliveries"
            value={inTransitDeliveries.length}
            subtitle="En-route or assigned"
            color="indigo"
          />
          <StatsCard
            icon={Award}
            title="Completed Receipts"
            value={deliveredReceipts.length}
            subtitle="Meals distributed"
            color="purple"
          />
        </div>

        {/* Active Deliveries Arriving Soon Banner */}
        {inTransitDeliveries.length > 0 && (
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-700" />
                <h2 className="text-base font-extrabold text-emerald-950">Active Deliveries Arriving Soon</h2>
              </div>
              <span className="text-xs text-emerald-800 font-bold bg-emerald-100 px-3 py-1 rounded-full">
                {inTransitDeliveries.length} En-Route
              </span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              When a volunteer driver delivers the food, verify the condition and click <strong>Confirm Receipt</strong> to complete the rescue loop.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {inTransitDeliveries.map((p) => (
                <div key={p.id} className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-gray-400">Task #{p.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'IN_TRANSIT' ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {p.status === 'IN_TRANSIT' ? '🚚 In Transit' : 'Volunteer Assigned'}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">{p.donation_title}</h4>
                    <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                      Quantity: {p.quantity} {p.unit} ({p.donation_category})
                    </p>
                  </div>
                  <div className="space-y-1 text-xs text-gray-500 pt-1 border-t border-gray-100">
                    <p><strong>From Donor:</strong> {p.donor_username} ({p.pickup_location})</p>
                    <p><strong>Driver:</strong> {p.volunteer_username || 'Assigning volunteer'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleConfirmReceipt(p.id)}
                    disabled={actionLoading === `confirm-${p.id}`}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Delivery Receipt</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section: Recent Requests & Available Food Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Requests */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-sm text-gray-900">Recent Food Requests</h3>
              <button
                type="button"
                onClick={() => switchTab('requests')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                View All ({myRequests.length})
              </button>
            </div>
            {myRequests.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                You haven't requested any food donations yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {myRequests.slice(0, 5).map((req) => (
                  <div key={req.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <h4 className="font-bold text-gray-900">{req.donation_title}</h4>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        Requested: <strong>{req.requested_quantity} {req.donation_unit}</strong> • Donor: {req.donor_username}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      req.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                      req.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                      req.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fresh Available Food Nearby Snapshot */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-sm text-gray-900">Available Surplus Food Nearby</h3>
              <button
                type="button"
                onClick={() => switchTab('find')}
                className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
              >
                Browse All ({openAvailableDonations.length})
              </button>
            </div>
            {openAvailableDonations.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                No surplus food currently listed in your area.
              </div>
            ) : (
              <div className="space-y-3">
                {openAvailableDonations.slice(0, 3).map((d) => (
                  <div key={d.id} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shrink-0 border border-gray-200">
                        <img
                          src={d.image || d.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80'}
                          alt={d.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-gray-900 truncate">{d.title}</h5>
                        <p className="text-emerald-700 font-semibold text-[11px]">
                          {d.available_quantity} {d.unit} left • {d.food_type || d.category}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStartRequest(d)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-2xs shrink-0 cursor-pointer"
                    >
                      + Request
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-left">
      {/* Toast Alert Message */}
      {actionMessage && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-md animate-fadeIn ${
          actionMessage.type === 'success' ? 'bg-emerald-600 text-white' :
          actionMessage.type === 'error' ? 'bg-rose-600 text-white' :
          'bg-blue-600 text-white'
        }`}>
          {actionMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span className="flex-1">{actionMessage.text}</span>
          <button onClick={() => setActionMessage(null)} className="opacity-80 hover:opacity-100 font-bold text-xs">✕</button>
        </div>
      )}

      {/* Render Active Tab */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-gray-500">Loading FoodBridge NGO Workspace...</p>
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && <DashboardOverviewTab />}
          {activeTab === 'find' && <FindDonationsTab />}
          {activeTab === 'request' && <RequestFoodTab />}
          {activeTab === 'requests' && <MyRequestsTab />}
          {activeTab === 'deliveries' && <TrackDeliveriesTab />}
          {activeTab === 'receipts' && <ConfirmReceiptTab />}
          {activeTab === 'history' && <DonationHistoryTab />}
          {activeTab === 'distribution' && <BeneficiaryDistributionTab />}
          {activeTab === 'analytics' && <ImpactAnalyticsTab />}
          {activeTab === 'notifications' && <NotificationsTab />}
          {activeTab === 'profile' && <NgoProfileTab />}
        </>
      )}

      {/* Safety Incident & User Report Modal */}
      <ReportUserModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetUser={reportTargetUser}
        donation={reportDonation}
        contextTitle={reportContextTitle}
        onSuccess={() => {
          setActionMessage({
            type: 'success',
            text: 'Your report has been submitted to FoodBridge administrators for safety investigation.'
          });
        }}
      />
    </div>
  );
}
