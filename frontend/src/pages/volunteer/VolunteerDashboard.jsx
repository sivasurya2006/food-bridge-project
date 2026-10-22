import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import StatsCard from '../../components/StatsCard';
import VerifyOtpModal from '../../components/VerifyOtpModal';
import ReportUserModal from '../../components/ReportUserModal';
import {
  LayoutDashboard, Utensils, Truck, Clock, BarChart3,
  User, CheckCircle2, KeyRound, MapPin, Building2,
  AlertCircle, ShieldCheck, Phone, ArrowRight, Calendar,
  Sparkles, RefreshCw, Award, LogOut, Search, Filter,
  Navigation, Check, Sliders, AlertTriangle
} from 'lucide-react';

export default function VolunteerDashboard({ defaultTab = 'dashboard' }) {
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
    const targetPath = tabId === 'dashboard' ? '/volunteer/dashboard' : `/volunteer/${tabId}`;
    navigate(targetPath);
  };

  // Main Data States
  const [availableTasks, setAvailableTasks] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // OTP Modal State
  const [selectedPickupForOtp, setSelectedPickupForOtp] = useState(null);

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
  const [taskSearch, setTaskSearch] = useState('');
  const [taskAreaFilter, setTaskAreaFilter] = useState('ALL');
  const [deliveryFilter, setDeliveryFilter] = useState('ALL');
  const [deliverySearch, setDeliverySearch] = useState('');

  // Load Volunteer Data
  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [availRes, myRes, sumRes] = await Promise.allSettled([
        api.getVolunteerTasks(),
        api.getMyVolunteerTasks(),
        api.getAnalyticsSummary(),
      ]);

      if (availRes.status === 'fulfilled' && availRes.value?.data) {
        const list = Array.isArray(availRes.value.data) ? availRes.value.data : (availRes.value.data.results || []);
        setAvailableTasks(list);
      }

      if (myRes.status === 'fulfilled' && myRes.value?.data) {
        const list = Array.isArray(myRes.value.data) ? myRes.value.data : (myRes.value.data.results || []);
        setMyTasks(list);
      }

      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setAnalyticsSummary(sumRes.value.data);
      }
    } catch (err) {
      console.error("Volunteer dashboard load error:", err);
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

  // Accept a Pickup Task
  const handleAcceptTask = async (taskId) => {
    setActionLoading(`accept-${taskId}`);
    try {
      await api.acceptPickupTask(taskId);
      showFeedback('success', `Task #${taskId} accepted! Please proceed to the donor's collection location.`);
      await loadData(true);
      switchTab('deliveries');
    } catch (err) {
      showFeedback('error', err.response?.data?.error || "Failed to accept task. Another volunteer may have claimed it.");
      await loadData(true);
    } finally {
      setActionLoading(null);
    }
  };

  // Toggle Availability state
  const handleToggleAvailability = async (newStatus) => {
    setActionLoading('toggle-avail');
    try {
      await api.updateMe({ availability: newStatus });
      await refreshUser();
      showFeedback('success', `Status updated: You are now marked as ${newStatus}.`);
    } catch (err) {
      showFeedback('error', 'Failed to update availability status.');
    } finally {
      setActionLoading(null);
    }
  };

  // Metrics
  const activeAssignedTasks = myTasks.filter((t) => t.status === 'ASSIGNED' || t.status === 'IN_TRANSIT');
  const completedTasks = myTasks.filter((t) => t.status === 'DELIVERED');
  const urgentTasks = availableTasks.filter((t) => {
    const deadline = new Date(t.pickup_deadline || t.created_at);
    return (deadline - new Date()) / (1000 * 3600) < 4;
  });

  const totalServingsDelivered = completedTasks.reduce((acc, t) => acc + (Number(t.quantity) || 0), 0);
  const isAvailable = (user?.volunteer_profile?.availability || 'Available') === 'Available';

  const volunteerName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : (user?.username || 'Volunteer');

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // =========================================================================
  // TAB 2: FIND PICKUP TASKS
  // =========================================================================
  const FindTasksTab = () => {
    const filtered = availableTasks.filter((t) => {
      if (taskAreaFilter !== 'ALL' && t.city && !t.city.toLowerCase().includes(taskAreaFilter.toLowerCase())) return false;
      if (taskSearch.trim()) {
        const q = taskSearch.toLowerCase();
        return (
          (t.donation_title || '').toLowerCase().includes(q) ||
          (t.donor_username || '').toLowerCase().includes(q) ||
          (t.receiver_org_name || '').toLowerCase().includes(q) ||
          (t.pickup_location || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600 mb-1">
            <Truck className="w-4 h-4" />
            <span>Open Tasks Dispatch</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Find Pickup Tasks</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Available food pickups, distance/service area, quantity, deadline and instant task acceptance.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Search by food dish, donor, kitchen location or NGO..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
              />
            </div>
            <select
              value={taskAreaFilter}
              onChange={(e) => setTaskAreaFilter(e.target.value)}
              className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">All Service Areas</option>
              <option value="Metro City">Metro City</option>
              <option value="Chennai">Chennai</option>
              <option value="Bangalore">Bangalore</option>
            </select>
          </div>
        </div>

        {/* Tasks Grid */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-base font-bold text-gray-800">All Pickups Currently Assigned!</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              There are no pending unassigned pickup tasks in your area right now. Thank you for being ready!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((t) => {
              const deadline = new Date(t.pickup_deadline || t.created_at);
              const isUrgent = (deadline - new Date()) / (1000 * 3600) < 4;

              return (
                <div key={t.id} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Task #{t.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isUrgent ? 'bg-rose-100 text-rose-800 animate-pulse' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isUrgent ? '⚡ Urgent Collection' : 'Open for Acceptance'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-extrabold text-gray-900">{t.donation_title}</h3>
                      <p className="text-xs text-emerald-700 font-bold mt-0.5">
                        Quantity: {t.quantity} {t.unit} ({t.donation_category})
                      </p>
                    </div>

                    {/* Route Waypoints */}
                    <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-gray-900 block">1. Pickup Bay (Donor)</strong>
                          <span className="text-gray-600">{t.donor_username} • {t.pickup_location}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 pt-2 border-t border-gray-200/60">
                        <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-gray-900 block">2. Delivery Destination (NGO)</strong>
                          <span className="text-gray-600">{t.receiver_org_name || t.receiver_username} • {t.receiver_address || 'NGO Distribution Bay'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        Safe deadline: {deadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-semibold text-gray-600">
                        Area: {user?.volunteer_profile?.service_area || 'Central'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAcceptTask(t.id)}
                    disabled={actionLoading === `accept-${t.id}`}
                    className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-xl shadow-sm shadow-amber-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {actionLoading === `accept-${t.id}` ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Accepting Task...</span>
                      </>
                    ) : (
                      <>
                        <Truck className="w-4 h-4" />
                        <span>Accept Pickup Task</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // TAB 3: MY DELIVERIES
  // =========================================================================
  const MyDeliveriesTab = () => {
    const filtered = myTasks.filter((t) => {
      if (deliveryFilter === 'ACTIVE' && !['ASSIGNED', 'IN_TRANSIT'].includes(t.status)) return false;
      if (deliveryFilter === 'DELIVERED' && t.status !== 'DELIVERED') return false;
      if (deliverySearch.trim()) {
        const q = deliverySearch.toLowerCase();
        return (
          (t.donation_title || '').toLowerCase().includes(q) ||
          (t.donor_username || '').toLowerCase().includes(q) ||
          (t.receiver_org_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">My Deliveries Log</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Accepted tasks, pickup instructions, delivery progress and live task completion status.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl w-full sm:w-auto">
            {['ALL', 'ACTIVE', 'DELIVERED'].map((st) => (
              <button
                key={st}
                onClick={() => setDeliveryFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  deliveryFilter === st ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {st === 'ALL' ? 'All Deliveries' : st === 'ACTIVE' ? '🚚 In Progress' : '✓ Completed'}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={deliverySearch}
              onChange={(e) => setDeliverySearch(e.target.value)}
              placeholder="Search deliveries..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-3">
            <Truck className="w-10 h-10 text-gray-300 mx-auto" />
            <h3 className="font-bold text-gray-800">No delivery tasks found</h3>
            <p className="text-xs text-gray-400">
              Browse available tasks to claim a new approved food collection.
            </p>
            <button
              onClick={() => switchTab('tasks')}
              className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs rounded-xl transition"
            >
              Find Pickup Tasks
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((t) => (
              <div key={t.id} className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center">
                      #{t.id}
                    </span>
                    <div>
                      <h4 className="font-extrabold text-base text-gray-900">{t.donation_title}</h4>
                      <p className="text-xs text-emerald-700 font-bold">
                        Quantity: {t.quantity} {t.unit} ({t.donation_category})
                      </p>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold self-start sm:self-auto ${
                    t.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' :
                    t.status === 'IN_TRANSIT' ? 'bg-blue-100 text-blue-800 animate-pulse' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {t.status === 'DELIVERED' ? '✓ Handover Completed' :
                     t.status === 'IN_TRANSIT' ? '🚚 In Transit to NGO' :
                     '📍 Collect from Donor'}
                  </span>
                </div>

                {/* Waypoint details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-emerald-800 block">Step 1: Donor Collection</span>
                    <p className="font-bold text-gray-900">{t.donor_username}</p>
                    <p className="text-gray-600">{t.pickup_location}</p>
                    {t.donor_phone && (
                      <p className="text-emerald-700 font-semibold pt-1">
                        Phone: {t.donor_phone}
                      </p>
                    )}
                  </div>

                  <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-blue-800 block">Step 2: NGO Destination</span>
                    <p className="font-bold text-gray-900">{t.receiver_org_name || t.receiver_username}</p>
                    <p className="text-gray-600">{t.receiver_address || 'Registered NGO Center'}</p>
                    {t.receiver_phone && (
                      <p className="text-blue-700 font-semibold pt-1">
                        Phone: {t.receiver_phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Status action buttons */}
                {t.status === 'ASSIGNED' && (
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-amber-50/60 p-4 rounded-2xl border border-amber-200">
                    <div className="text-xs text-amber-900">
                      <strong className="block font-bold">Ask Donor for Handover OTP</strong>
                      <span>Enter the 6-digit PIN given by the donor to verify collection and start transit.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPickupForOtp(t)}
                      className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Input Donor OTP</span>
                    </button>
                  </div>
                )}

                {t.status === 'IN_TRANSIT' && (
                  <div className="p-3 bg-blue-50 rounded-xl text-blue-800 text-xs font-semibold flex items-center gap-2 border border-blue-200">
                    <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Food Collected! Please deliver to the destination NGO. The NGO will confirm final receipt upon arrival.</span>
                  </div>
                )}

                {/* Report Pickup / Party Issue */}
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => openReportModal({
                      user: { username: t.donor_username, role: 'DONOR' },
                      donation: { id: t.donation_request_id, title: t.donation_title },
                      contextTitle: `Delivery Task #${t.id} - ${t.donation_title}`
                    })}
                    className="text-[11px] font-bold text-gray-400 hover:text-rose-600 flex items-center gap-1 transition cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Report Issue with Pickup / Party</span>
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
  // TAB 4: SCHEDULE & AVAILABILITY
  // =========================================================================
  const ScheduleAvailabilityTab = () => {
    const [statusToggle, setStatusToggle] = useState(user?.volunteer_profile?.availability || 'Available');
    const [serviceArea, setServiceArea] = useState(user?.volunteer_profile?.service_area || 'Central District / Downtown');
    const [vehicleType, setVehicleType] = useState(user?.volunteer_profile?.vehicle_type || 'Two-Wheeler / Motorcycle');
    const [radius, setRadius] = useState('10 km');
    const [saving, setSaving] = useState(false);

    const handleSaveSchedule = async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
        await api.updateMe({
          availability: statusToggle,
          service_area: serviceArea,
          vehicle_type: vehicleType,
        });
        await refreshUser();
        showFeedback('success', 'Volunteer schedule, availability and transport preferences saved!');
      } catch (err) {
        showFeedback('error', 'Failed to save schedule preferences.');
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="max-w-3xl bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600 mb-1">
            <Clock className="w-4 h-4" />
            <span>Driver Preferences</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Schedule &amp; Availability</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your duty status, operating time slots, preferred service area, and vehicle details.
          </p>
        </div>

        {/* Master Availability Toggle Card */}
        <div className={`p-5 rounded-3xl border-2 transition-all flex flex-col sm:flex-row items-center justify-between gap-4 ${
          statusToggle === 'Available'
            ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
            : 'bg-slate-50 border-slate-300 text-slate-700'
        }`}>
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className={`w-3 h-3 rounded-full ${statusToggle === 'Available' ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
              <h4 className="font-extrabold text-base">
                Status: {statusToggle === 'Available' ? 'Available for Rescues' : 'Off-Duty / Unavailable'}
              </h4>
            </div>
            <p className="text-xs opacity-80">
              {statusToggle === 'Available'
                ? 'You are active to accept open food rescue dispatches and receive new pickup alerts.'
                : 'You are currently off-duty. You will not receive urgent notifications until toggled on.'}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStatusToggle('Available')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusToggle === 'Available'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Set Available
            </button>
            <button
              type="button"
              onClick={() => setStatusToggle('Unavailable')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusToggle === 'Unavailable'
                  ? 'bg-gray-800 text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Set Off-Duty
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSchedule} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Preferred Service Area / District
              </label>
              <select
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              >
                <option value="All City">All City Areas</option>
                <option value="Central District / Downtown">Central District / Downtown</option>
                <option value="North Zone">North Zone</option>
                <option value="South Suburbs">South Suburbs</option>
                <option value="Eastern Coastal Belt">Eastern Coastal Belt</option>
                <option value="Western Tech Corridor">Western Tech Corridor</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Transport / Vehicle Mode
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              >
                <option value="Two-Wheeler / Motorcycle">Two-Wheeler / Motorcycle</option>
                <option value="Bicycle / Eco Ride">Bicycle / Eco Ride</option>
                <option value="Auto / Three-Wheeler">Auto / Three-Wheeler</option>
                <option value="Van / Four-Wheeler Car">Van / Four-Wheeler Car</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Operating Range Radius
            </label>
            <div className="grid grid-cols-4 gap-2">
              {['5 km', '10 km', '15 km', '25 km'].map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setRadius(r)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    radius === r
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Save Schedule &amp; Preferences</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  // =========================================================================
  // TAB 5: MY IMPACT
  // =========================================================================
  const MyImpactTab = () => {
    const co2Avoided = Math.round(totalServingsDelivered * 2.5);

    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">My Volunteer Impact</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Completed deliveries, servings delivered, contribution history and community rescue achievements.
          </p>
        </div>

        {/* High-level Impact Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-6 bg-gradient-to-tr from-amber-500 to-orange-600 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-amber-100 uppercase tracking-wider">Deliveries Completed</span>
            <div className="text-3xl font-black tracking-tight">{completedTasks.length}</div>
            <p className="text-[11px] text-amber-100 font-medium">Safe donor-to-NGO handovers</p>
          </div>

          <div className="p-6 bg-gradient-to-tr from-emerald-600 to-teal-700 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">Servings Rescued</span>
            <div className="text-3xl font-black tracking-tight">{totalServingsDelivered}</div>
            <p className="text-[11px] text-emerald-100 font-medium">Meals provided to hungry people</p>
          </div>

          <div className="p-6 bg-gradient-to-tr from-blue-600 to-indigo-700 text-white rounded-3xl shadow-sm space-y-1">
            <span className="text-xs font-bold text-blue-100 uppercase tracking-wider">CO2 Emissions Saved</span>
            <div className="text-3xl font-black tracking-tight">{co2Avoided} kg</div>
            <p className="text-[11px] text-blue-100 font-medium">Reduced landfill gas impact</p>
          </div>
        </div>

        {/* Achievements Section */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900">Volunteer Hero Badges &amp; Achievements</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'First Food Rescue', desc: 'Successfully collected and delivered your first donation.', earned: completedTasks.length >= 1 },
              { title: 'Rapid Dispatcher', desc: 'Completed a pickup and delivery under 60 minutes.', earned: completedTasks.length >= 2 },
              { title: '100 Servings Hero', desc: 'Transported over 100 surplus servings to shelter homes.', earned: totalServingsDelivered >= 100 },
              { title: 'Cold-Chain Guardian', desc: 'Verified 100% safe temperature container transport.', earned: true },
            ].map((b) => (
              <div key={b.title} className={`p-4 rounded-2xl border transition ${
                b.earned ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200 opacity-60'
              }`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <Award className={`w-5 h-5 ${b.earned ? 'text-amber-600' : 'text-gray-400'}`} />
                  <h4 className="font-bold text-xs text-gray-900">{b.title}</h4>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">{b.desc}</p>
                <span className={`inline-block mt-2 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                  b.earned ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                }`}>
                  {b.earned ? '✓ Unlocked' : 'In Progress'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Contribution History Table */}
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50/70 border-b border-gray-100 font-bold text-xs text-gray-700">
            Recent Completed Delivery Log
          </div>
          {completedTasks.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              Complete your first delivery to see your personal contribution log here!
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {completedTasks.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-bold text-gray-900">{t.donation_title}</h5>
                    <p className="text-gray-500 text-[11px]">
                      From: {t.donor_username} → To: {t.receiver_org_name || t.receiver_username}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-emerald-700 block">{t.quantity} {t.unit}</span>
                    <span className="text-[10px] text-gray-400">Delivered</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 6: MY PROFILE
  // =========================================================================
  const VolunteerProfileTab = () => {
    const [profileForm, setProfileForm] = useState({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || '',
      city: user?.city || 'Metro City',
      pincode: user?.pincode || '',
      vehicle_type: user?.volunteer_profile?.vehicle_type || 'Two-Wheeler / Motorcycle',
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
          first_name: profileForm.first_name,
          last_name: profileForm.last_name,
          email: profileForm.email,
          phone: profileForm.phone,
          address: profileForm.address,
          city: profileForm.city,
          pincode: profileForm.pincode,
          vehicle_type: profileForm.vehicle_type,
        };

        if (profileForm.new_password) {
          payload.current_password = profileForm.current_password;
          payload.new_password = profileForm.new_password;
        }

        await api.updateMe(payload);
        await refreshUser();
        showFeedback('success', 'Volunteer profile details updated successfully!');
        setProfileForm((prev) => ({
          ...prev,
          current_password: '',
          new_password: '',
          confirm_password: '',
        }));
      } catch (err) {
        showFeedback('error', err.response?.data?.error || 'Failed to update profile.');
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="max-w-3xl bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600 mb-1">
            <User className="w-4 h-4" />
            <span>Driver Account</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">My Profile &amp; Verification</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Personal details, contact information, transport verification status and account credentials.
          </p>
        </div>

        {/* Verified Badge banner */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-emerald-950">Verified FoodBridge Rescue Volunteer</h4>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                Active ✓
              </span>
            </div>
            <p className="text-xs text-emerald-800 mt-0.5">
              Authorized to collect food donations from commercial kitchens and deliver to verified partner NGOs.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">First Name</label>
              <input
                type="text"
                value={profileForm.first_name}
                onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Last Name</label>
              <input
                type="text"
                value={profileForm.last_name}
                onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Phone Number</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Residential Base Address</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold"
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
                  className="w-2/3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={profileForm.pincode}
                  onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                  placeholder="Pin"
                  className="w-1/3 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center"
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
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  // =========================================================================
  // TAB 1: DASHBOARD
  // =========================================================================
  const DashboardTab = () => {
    return (
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-600 mb-1">
              <Truck className="w-4 h-4" />
              <span>Volunteer Dispatch Center</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                ✓ Verified Active Driver
              </span>
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">
              {getGreeting()}, {volunteerName}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Operating Area: <strong>{user?.volunteer_profile?.service_area || 'Central District'}</strong> • Vehicle: <strong>{user?.volunteer_profile?.vehicle_type || 'Two-Wheeler'}</strong>
            </p>
          </div>

          {/* Quick Availability Status Pill & Toggle */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleToggleAvailability(isAvailable ? 'Unavailable' : 'Available')}
              disabled={actionLoading === 'toggle-avail'}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border shadow-2xs cursor-pointer ${
                isAvailable
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
              <span>{isAvailable ? 'Status: Available' : 'Status: Off-Duty'}</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('tasks')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>Open Tasks ({availableTasks.length})</span>
            </button>
          </div>
        </div>

        {/* 4 Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            icon={Truck}
            title="Open Tasks in City"
            value={availableTasks.length}
            subtitle="Ready for pickup acceptance"
            color="amber"
          />
          <StatsCard
            icon={KeyRound}
            title="My Active Deliveries"
            value={activeAssignedTasks.length}
            subtitle="Assigned or in-transit"
            color="blue"
          />
          <StatsCard
            icon={CheckCircle2}
            title="Completed Deliveries"
            value={completedTasks.length}
            subtitle="Handed over to NGOs"
            color="emerald"
          />
          <StatsCard
            icon={Award}
            title="Servings Delivered"
            value={totalServingsDelivered}
            subtitle="Meals brought to shelters"
            color="purple"
          />
        </div>

        {/* Active Deliveries in Progress (Crucial Step 5 of workflow!) */}
        {activeAssignedTasks.length > 0 && (
          <div className="bg-blue-50/70 border border-blue-200 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-extrabold text-blue-950">Active Delivery In Progress</h2>
              </div>
              <span className="text-xs text-blue-700 font-bold bg-blue-100 px-3 py-1 rounded-full">
                {activeAssignedTasks.length} In Progress
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeAssignedTasks.map((t) => (
                <div key={t.id} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-gray-400">Task #{t.id}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === 'IN_TRANSIT' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {t.status === 'IN_TRANSIT' ? '🚚 In Transit to NGO' : '📍 Awaiting Donor Collection'}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-gray-900">{t.donation_title}</h4>
                    <p className="text-xs text-emerald-700 font-bold mt-0.5">
                      Quantity: {t.quantity} {t.unit} ({t.donation_category})
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl space-y-2 text-xs text-gray-600 border border-gray-100">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-gray-900 block">1. Collect From (Donor):</strong>
                        <span>{t.donor_username} • {t.pickup_location}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 pt-1 border-t border-gray-200/60">
                      <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-gray-900 block">2. Deliver To (NGO):</strong>
                        <span>{t.receiver_org_name || t.receiver_username} • {t.receiver_address || 'NGO Center'}</span>
                      </div>
                    </div>
                  </div>

                  {t.status === 'ASSIGNED' ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPickupForOtp(t)}
                      className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Input Donor OTP to Confirm Collection</span>
                    </button>
                  ) : (
                    <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl text-center text-xs font-semibold border border-emerald-100">
                      ✓ Food In Transit. Transport to NGO for final confirmation.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Urgent Open Tasks Section */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">Urgent Open Tasks in Service Area</h3>
              <p className="text-xs text-gray-400 mt-0.5">Approved food donations requiring prompt collection</p>
            </div>
            <button
              type="button"
              onClick={() => switchTab('tasks')}
              className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
            >
              Browse All ({availableTasks.length})
            </button>
          </div>

          {availableTasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No open tasks currently awaiting volunteer assignment.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {availableTasks.slice(0, 3).map((t) => (
                <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{t.donation_title}</h4>
                    <p className="text-gray-500 mt-0.5">
                      {t.quantity} {t.unit} • From: <strong>{t.donor_username}</strong> ({t.pickup_location}) → To: <strong>{t.receiver_org_name || t.receiver_username}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAcceptTask(t.id)}
                    disabled={actionLoading === `accept-${t.id}`}
                    className="self-start sm:self-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-2xs transition shrink-0 cursor-pointer"
                  >
                    Accept Task →
                  </button>
                </div>
              ))}
            </div>
          )}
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
          'bg-amber-600 text-white'
        }`}>
          {actionMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span className="flex-1">{actionMessage.text}</span>
          <button onClick={() => setActionMessage(null)} className="opacity-80 hover:opacity-100 font-bold text-xs">✕</button>
        </div>
      )}

      {/* Render Active Tab */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-gray-500">Loading Volunteer Transportation Hub...</p>
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'tasks' && <FindTasksTab />}
          {activeTab === 'deliveries' && <MyDeliveriesTab />}
          {activeTab === 'schedule' && <ScheduleAvailabilityTab />}
          {activeTab === 'impact' && <MyImpactTab />}
          {activeTab === 'profile' && <VolunteerProfileTab />}
        </>
      )}

      {/* OTP verification modal */}
      {selectedPickupForOtp && (
        <VerifyOtpModal
          pickup={selectedPickupForOtp}
          onClose={() => setSelectedPickupForOtp(null)}
          onSuccess={async () => {
            setSelectedPickupForOtp(null);
            showFeedback('success', 'Collection verified with Donor OTP! Status updated to IN TRANSIT.');
            await loadData(true);
          }}
        />
      )}

      {/* Safety Incident & User Report Modal */}
      <ReportUserModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetUser={reportTargetUser}
        donation={reportDonation}
        contextTitle={reportContextTitle}
        onSuccess={() => {
          showFeedback('success', 'Your incident report has been submitted to FoodBridge Safety administrators.');
        }}
      />
    </div>
  );
}
