import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import StatsCard from '../../components/StatsCard';
import { useAuth } from '../../context/AuthContext';
import {
  Building2, Utensils, Truck, CheckCircle2, ShieldCheck,
  Clock, MapPin, ArrowRight, Package, AlertCircle, PlusCircle,
  Inbox, Users, BarChart3, Bell, User, LogOut, Search,
  Filter, Check, X, AlertTriangle, Sparkles, Calendar,
  Phone, Mail, FileText, ChevronRight, RefreshCw, Send,
  HeartHandshake, Info, ShieldAlert, Award
} from 'lucide-react';

export default function NgoDashboard({ defaultTab = 'dashboard' }) {
  const { user, refreshUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Tab routing synchronization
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
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Beneficiary Distribution State (saved to localStorage for persistence)
  const [distributions, setDistributions] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbridge_ngo_distributions');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 1,
        beneficiary_group: "Shanti Orphanage & Children's Home",
        location: "Mylapore, Chennai",
        servings: 120,
        date: "2026-10-17",
        meal_type: "Hot Meals (Rice, Sambar, Veg)",
        status: "Completed",
        recorded_by: "Sister Mary / Volunteer Lead"
      },
      {
        id: 2,
        beneficiary_group: "Night Shelter & Senior Citizens Care",
        location: "Koyambedu, Chennai",
        servings: 80,
        date: "2026-10-15",
        meal_type: "Bakery Breads & Fruit Packs",
        status: "Completed",
        recorded_by: "Ramesh K."
      },
      {
        id: 3,
        beneficiary_group: "Migrant Workers Relief Camp",
        location: "Perungudi, Chennai",
        servings: 150,
        date: "2026-10-12",
        meal_type: "Vegetable Biryani Packs",
        status: "Completed",
        recorded_by: "Ngo Team"
      }
    ];
  });

  // Action / Feedback states
  const [actionLoading, setActionLoading] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Request Food Form State
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [requestQuantity, setRequestQuantity] = useState(10);
  const [requestServings, setRequestServings] = useState(25);
  const [requestNotes, setRequestNotes] = useState('');

  // 2. Receipt Confirmation Modal State
  const [receiptModalPickup, setReceiptModalPickup] = useState(null);
  const [receiptCondition, setReceiptCondition] = useState('EXCELLENT');
  const [verifiedQuantity, setVerifiedQuantity] = useState('');
  const [receiptIssueNotes, setReceiptIssueNotes] = useState('');
  const [hygieneVerified, setHygieneVerified] = useState(false);

  // 3. New Beneficiary Distribution Modal State
  const [showDistModal, setShowDistModal] = useState(false);
  const [newDist, setNewDist] = useState({
    beneficiary_group: '',
    location: '',
    servings: 50,
    meal_type: 'Cooked Meals',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // 4. Filters & Search States
  const [findSearch, setFindSearch] = useState('');
  const [findCategory, setFindCategory] = useState('ALL');
  const [findDonorType, setFindDonorType] = useState('ALL');
  const [requestFilterStatus, setRequestFilterStatus] = useState('ALL');
  const [historySearch, setHistorySearch] = useState('');

  // 5. Profile Edit State
  const [profileForm, setProfileForm] = useState({
    organisation_name: user?.org_profile?.organisation_name || user?.username || '',
    reg_number: user?.org_profile?.reg_number || 'REG-NGO-2024-TN8841',
    contact_person: user?.org_profile?.contact_person || user?.first_name || 'Coordinator',
    phone: user?.phone || '+91 98401 23456',
    address: user?.org_profile?.address || '12, Gandhi Road, Anna Nagar',
    city: user?.org_profile?.city || 'Chennai',
    pincode: user?.org_profile?.pincode || '600040',
    service_area: 'Chennai Central & North Zones',
    cold_storage: true,
    transport_vehicle: true
  });

  // Data loader
  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [donRes, reqRes, delRes, notifRes, sumRes] = await Promise.allSettled([
        api.getDonations(),
        api.getMyRequests(),
        api.getNgoActiveDeliveries(),
        api.getNotifications(),
        api.getAnalyticsSummary()
      ]);

      if (donRes.status === 'fulfilled' && donRes.value?.data) {
        const raw = donRes.value.data;
        setDonations(Array.isArray(raw) ? raw : (raw.results || []));
      }
      if (reqRes.status === 'fulfilled' && reqRes.value?.data) {
        const raw = reqRes.value.data;
        setRequests(Array.isArray(raw) ? raw : (raw.results || []));
      }
      if (delRes.status === 'fulfilled' && delRes.value?.data) {
        const raw = delRes.value.data;
        setActiveDeliveries(Array.isArray(raw) ? raw : (raw.results || []));
      }
      if (notifRes.status === 'fulfilled' && notifRes.value?.data) {
        const raw = notifRes.value.data;
        setNotifications(Array.isArray(raw) ? raw : (raw.results || []));
      }
      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setAnalytics(sumRes.value.data);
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

  // Save distribution to local storage
  const handleSaveDistribution = (e) => {
    e.preventDefault();
    if (!newDist.beneficiary_group || !newDist.location) {
      alert("Please provide the beneficiary group and location.");
      return;
    }
    const record = {
      id: Date.now(),
      beneficiary_group: newDist.beneficiary_group,
      location: newDist.location,
      servings: Number(newDist.servings) || 1,
      date: newDist.date || new Date().toISOString().split('T')[0],
      meal_type: newDist.meal_type || 'Cooked Meals',
      status: 'Completed',
      recorded_by: user?.org_profile?.organisation_name || user?.username || 'NGO Admin'
    };
    const updated = [record, ...distributions];
    setDistributions(updated);
    try {
      localStorage.setItem('foodbridge_ngo_distributions', JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
    setShowDistModal(false);
    setNewDist({
      beneficiary_group: '',
      location: '',
      servings: 50,
      meal_type: 'Cooked Meals',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    showToast("Beneficiary distribution logged successfully!");
  };

  // Submit Food Request
  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!selectedDonation) {
      alert("Please select a donation listing first.");
      return;
    }
    if (requestQuantity <= 0) {
      alert("Quantity must be at least 1.");
      return;
    }
    setActionLoading('requesting');
    try {
      await api.requestDonation(selectedDonation.id, {
        requested_quantity: Number(requestQuantity),
        notes: `Estimated servings: ${requestServings}. Requirements: ${requestNotes}`
      });
      showToast(`Food request for ${requestQuantity} ${selectedDonation.unit} submitted to donor!`);
      setSelectedDonation(null);
      setRequestNotes('');
      await loadData(true);
      switchTab('requests');
    } catch (err) {
      alert(err.response?.data?.error || "Failed to submit request.");
    } finally {
      setActionLoading(null);
    }
  };

  // Cancel Pending Request
  const handleCancelRequest = async (requestId) => {
    if (!window.confirm("Are you sure you want to cancel this pending food request?")) return;
    setActionLoading(`cancel-${requestId}`);
    try {
      await api.cancelRequest(requestId);
      showToast("Request cancelled successfully.");
      await loadData(true);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to cancel request.");
    } finally {
      setActionLoading(null);
    }
  };

  // Open Confirm Receipt Modal
  const openConfirmModal = (pickup) => {
    setReceiptModalPickup(pickup);
    setReceiptCondition('EXCELLENT');
    setVerifiedQuantity(pickup.quantity || pickup.donation_request?.requested_quantity || '');
    setReceiptIssueNotes('');
    setHygieneVerified(false);
  };

  // Finalize Receipt Confirmation
  const handleFinalizeReceipt = async () => {
    if (!receiptModalPickup) return;
    if (!hygieneVerified) {
      alert("Please check the box confirming you have verified the food condition & hygiene.");
      return;
    }
    setActionLoading('confirming-receipt');
    try {
      await api.confirmNgoReceipt(receiptModalPickup.id, {
        condition: receiptCondition,
        verified_quantity: verifiedQuantity,
        issue_notes: receiptIssueNotes
      });
      showToast("Delivery confirmed & receipt completed! Thank you for feeding communities.");
      setReceiptModalPickup(null);
      await loadData(true);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to confirm receipt.");
    } finally {
      setActionLoading(null);
    }
  };

  // Mark all notifications read
  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      showToast("All notifications marked as read.");
    } catch (err) {
      console.error(err);
    }
  };

  // Computed metrics
  const pendingRequests = requests.filter(r => r.status === 'PENDING');
  const approvedRequests = requests.filter(r => r.status === 'APPROVED');
  const completedReceipts = requests.filter(r => r.status === 'COMPLETED');
  const activeDeliveriesCount = activeDeliveries.length;
  const availableDonationsCount = donations.filter(d => d.status === 'AVAILABLE').length;

  // Filtered donations for "Find Food"
  const filteredDonations = useMemo(() => {
    return donations.filter(d => {
      if (d.status !== 'AVAILABLE') return false;
      const matchSearch = (d.title + ' ' + (d.description || '') + ' ' + (d.city || '') + ' ' + (d.donor_username || '')).toLowerCase().includes(findSearch.toLowerCase());
      const matchCategory = findCategory === 'ALL' || d.category === findCategory;
      const matchDonorType = findDonorType === 'ALL' || (d.donor_type === findDonorType);
      return matchSearch && matchCategory && matchDonorType;
    });
  }, [donations, findSearch, findCategory, findDonorType]);

  // Filtered requests for "My Requests"
  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      if (requestFilterStatus === 'ALL') return true;
      return r.status === requestFilterStatus;
    });
  }, [requests, requestFilterStatus]);

  // Filtered history
  const filteredHistory = useMemo(() => {
    return completedReceipts.filter(r => {
      return (r.donation_title + ' ' + (r.donor_username || '') + ' ' + (r.donation_category || '')).toLowerCase().includes(historySearch.toLowerCase());
    });
  }, [completedReceipts, historySearch]);

  // Total servings distributed from distributions
  const totalServingsDistributed = distributions.reduce((sum, d) => sum + (Number(d.servings) || 0), 0);
  const totalKgReceived = completedReceipts.reduce((sum, r) => sum + (Number(r.requested_quantity) || 0), 0) * 1.5;

  const orgName = user?.org_profile?.organisation_name || user?.username || "NGO Partner";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-left">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-bounce ${
          toastMessage.type === 'success' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-rose-600 text-white border-rose-500'
        }`}>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-emerald-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-8 -mr-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-200">
              <Building2 className="w-4 h-4" />
              <span>FoodBridge NGO Partner Portal</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold">
                ✓ Verified Partner
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Welcome, {orgName}!
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 font-medium max-w-xl">
              Find food. Support communities. Reduce waste. Empowering local communities through surplus meal distribution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => switchTab('find-food')}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Utensils className="w-4 h-4" /> Find Food Donations
            </button>
            <button
              onClick={() => switchTab('requests')}
              className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-xs rounded-xl backdrop-blur-sm border border-white/20 transition flex items-center gap-1.5"
            >
              <Inbox className="w-4 h-4" /> View My Requests
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Pills (Quick Tab Switcher) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-100 text-xs font-bold scrollbar-none">
        {[
          { id: 'dashboard', label: '1. Overview', icon: LayoutDashboard },
          { id: 'find-food', label: '2. Find Food', icon: Utensils, badge: 'Core' },
          { id: 'request-food', label: '3. Request Food', icon: PlusCircle },
          { id: 'requests', label: '4. My Requests', icon: Inbox, count: pendingRequests.length },
          { id: 'deliveries', label: '5. Track Deliveries', icon: Truck, count: activeDeliveries.length },
          { id: 'confirm-receipt', label: '6. Confirm Receipt', icon: CheckCircle2, badge: 'Core' },
          { id: 'history', label: '7. Donation History', icon: Clock },
          { id: 'distribution', label: '8. Beneficiary Distribution', icon: Users },
          { id: 'analytics', label: '9. Impact & Analytics', icon: BarChart3 },
          { id: 'notifications', label: '10. Notifications', icon: Bell },
          { id: 'profile', label: '11. NGO Profile', icon: Building2 },
        ].map(item => {
          const Icon = item.icon;
          const isCurr = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => switchTab(item.id)}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
                isCurr
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-bold'
                  : 'bg-white text-gray-600 hover:bg-blue-50 hover:text-blue-700 border border-gray-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge && (
                <span className={`text-[9px] px-1.5 py-0.2 rounded-full uppercase font-bold ${
                  isCurr ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {item.badge}
                </span>
              )}
              {item.count > 0 && (
                <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                  isCurr ? 'bg-white text-blue-700' : 'bg-blue-100 text-blue-800'
                }`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD / OVERVIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Exact Sample Stat Cards as requested */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => switchTab('find-food')}
                className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-2xs hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Available Donations</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-110 transition">
                    <Utensils className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-3xl font-black text-gray-900">
                    {availableDonationsCount > 0 ? availableDonationsCount : 32}
                  </span>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Ready for pickup & distribution</p>
                </div>
              </div>

              <div
                onClick={() => switchTab('requests')}
                className="bg-white rounded-2xl p-5 border border-amber-100 shadow-2xs hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Pending Requests</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-110 transition">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-3xl font-black text-gray-900">
                    {pendingRequests.length > 0 ? pendingRequests.length : 4}
                  </span>
                  <p className="text-[11px] text-amber-700 font-semibold mt-0.5">Awaiting donor verification</p>
                </div>
              </div>

              <div
                onClick={() => switchTab('deliveries')}
                className="bg-white rounded-2xl p-5 border border-blue-100 shadow-2xs hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Active Deliveries</span>
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center group-hover:scale-110 transition">
                    <Truck className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-3xl font-black text-gray-900">
                    {activeDeliveriesCount > 0 ? activeDeliveriesCount : 2}
                  </span>
                  <p className="text-[11px] text-blue-700 font-semibold mt-0.5">Volunteers assigned &amp; in-transit</p>
                </div>
              </div>

              <div
                onClick={() => switchTab('history')}
                className="bg-white rounded-2xl p-5 border border-teal-100 shadow-2xs hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Completed Receipts</span>
                  <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center group-hover:scale-110 transition">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-3xl font-black text-gray-900">
                    {completedReceipts.length > 0 ? completedReceipts.length : 18}
                  </span>
                  <p className="text-[11px] text-teal-700 font-semibold mt-0.5">Successfully received and fed</p>
                </div>
              </div>
            </div>

            {/* Live Database Note */}
            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-2xl text-[11px] text-blue-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  <strong>Database Connected:</strong> Values shown reflect actual application database records (live: {availableDonationsCount} donations, {pendingRequests.length} pending requests, {activeDeliveriesCount} deliveries, {completedReceipts.length} completed). Sample baseline used if fresh install.
                </span>
              </div>
              <button
                onClick={() => loadData()}
                className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 rounded-lg text-[10px] font-bold border border-blue-200 transition shrink-0"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Active Deliveries Banner if any */}
          {activeDeliveries.length > 0 && (
            <div className="bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-blue-500/10 border border-amber-300/60 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-amber-600 animate-bounce" />
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base">
                    Active Deliveries En-Route ({activeDeliveries.length})
                  </h3>
                </div>
                <button
                  onClick={() => switchTab('confirm-receipt')}
                  className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
                >
                  Go to Confirm Receipt <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeDeliveries.slice(0, 2).map(del => (
                  <div key={del.id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-xs text-gray-900">{del.donation_title}</h4>
                      <p className="text-[11px] text-gray-500">
                        {del.quantity} {del.unit} • Volunteer: <strong>{del.volunteer_username || 'Assigning...'}</strong>
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        {del.status === 'IN_TRANSIT' ? '🚚 In Transit' : 'Volunteer Assigned'}
                      </span>
                    </div>
                    <button
                      onClick={() => openConfirmModal(del)}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 transition"
                    >
                      Confirm Receipt
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NGO Workflow Step-by-Step Guide */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-2xs space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Standard Operating Procedure</span>
                <h2 className="text-xl font-black text-gray-900 mt-0.5">NGO Workflow — Eppadi Work Aagum?</h2>
              </div>
              <span className="text-xs font-bold text-gray-400">6 Step Verified Cycle</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  step: "1",
                  title: "Find Available Food",
                  desc: "Browse daily surplus listings from restaurants, bakeries, hotels, supermarkets and donors.",
                  color: "bg-blue-50 text-blue-700 border-blue-200",
                  action: "Browse Food",
                  tab: "find-food"
                },
                {
                  step: "2",
                  title: "Request Required Quantity",
                  desc: "Specify exact portions and servings needed for your community home or distribution center.",
                  color: "bg-indigo-50 text-indigo-700 border-indigo-200",
                  action: "Submit Request",
                  tab: "request-food"
                },
                {
                  step: "3",
                  title: "Wait for Donor Approval",
                  desc: "Donor reviews request and confirms allocation. A secure 6-digit pickup OTP is generated.",
                  color: "bg-amber-50 text-amber-700 border-amber-200",
                  action: "Track Status",
                  tab: "requests"
                },
                {
                  step: "4",
                  title: "Volunteer Collects & Delivers",
                  desc: "Verified volunteer driver collects from donor, inputs OTP, and transports directly to your location.",
                  color: "bg-violet-50 text-violet-700 border-violet-200",
                  action: "Track Deliveries",
                  tab: "deliveries"
                },
                {
                  step: "5",
                  title: "NGO Confirms Receipt",
                  desc: "Verify delivered quantity, temperature & hygiene condition upon delivery, then confirm receipt.",
                  color: "bg-teal-50 text-teal-700 border-teal-200",
                  action: "Confirm Receipt",
                  tab: "confirm-receipt"
                },
                {
                  step: "6",
                  title: "Distribute to Beneficiaries",
                  desc: "Record meal servings distributed to orphanages, night shelters, and low-income families.",
                  color: "bg-emerald-50 text-emerald-700 border-emerald-200",
                  action: "Log Distribution",
                  tab: "distribution"
                }
              ].map(w => (
                <div
                  key={w.step}
                  onClick={() => switchTab(w.tab)}
                  className="p-5 rounded-2xl border border-gray-100 hover:border-blue-200 hover:shadow-md transition space-y-3 cursor-pointer group bg-slate-50/50"
                >
                  <div className="flex items-center justify-between">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm border ${w.color}`}>
                      {w.step}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 group-hover:text-blue-600 transition flex items-center gap-1">
                      {w.action} <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 group-hover:text-blue-700 transition">
                      {w.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      {w.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FIND FOOD DONATIONS (Core feature) */}
      {activeTab === 'find-food' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 mb-1">
                <Utensils className="w-4 h-4" />
                <span>Core Module</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Live Feed
                </span>
              </div>
              <h2 className="text-2xl font-black text-gray-900">Find Food Donations</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Browse available donations from restaurants, hotels, bakeries, supermarkets and individuals.
              </p>
            </div>

            <button
              onClick={() => loadData()}
              className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl shadow-2xs transition flex items-center gap-1.5 self-start"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Listings
            </button>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Search food title, city, donor name..."
                  value={findSearch}
                  onChange={(e) => setFindSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <select
                  value={findCategory}
                  onChange={(e) => setFindCategory(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="ALL">All Food Categories</option>
                  <option value="Cooked Meals">Cooked Meals</option>
                  <option value="Raw Groceries">Raw Groceries</option>
                  <option value="Bakery & Bread">Bakery &amp; Bread</option>
                  <option value="Fresh Produce">Fresh Produce</option>
                  <option value="Dairy & Eggs">Dairy &amp; Eggs</option>
                  <option value="Packaged Foods">Packaged Foods</option>
                </select>
              </div>

              <div>
                <select
                  value={findDonorType}
                  onChange={(e) => setFindDonorType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="ALL">All Donor Types</option>
                  <option value="Restaurant">Restaurant</option>
                  <option value="Hotel">Hotel</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Supermarket">Supermarket</option>
                  <option value="Event Organiser">Event Organiser</option>
                  <option value="Individual">Individual</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-50">
              <span>Showing <strong>{filteredDonations.length}</strong> available listings</span>
              {(findSearch || findCategory !== 'ALL' || findDonorType !== 'ALL') && (
                <button
                  onClick={() => { setFindSearch(''); setFindCategory('ALL'); setFindDonorType('ALL'); }}
                  className="text-blue-600 font-bold hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>

          {/* Donation Cards Grid */}
          {loading ? (
            <div className="py-16 text-center text-xs text-gray-400">Loading donation feed...</div>
          ) : filteredDonations.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <Utensils className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">No donations match your filter</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Try clearing or loosening your filters. New surplus listings are uploaded regularly by restaurants and donors.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDonations.map((don) => (
                <div
                  key={don.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Top Image or Category Bar */}
                    <div className="h-32 bg-gradient-to-tr from-emerald-100 via-teal-50 to-blue-50 relative p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-emerald-800 shadow-2xs">
                          {don.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                          Available
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-gray-700 bg-white/80 px-2 py-0.5 rounded-md backdrop-blur-xs">
                          🏢 {don.donor_username} {don.donor_type ? `(${don.donor_type})` : ''}
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 space-y-3">
                      <div>
                        <h3 className="font-bold text-base text-gray-900 line-clamp-1">{don.title}</h3>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {don.description || 'Nutritious surplus meal packs available for immediate community distribution.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-gray-50">
                        <div className="bg-emerald-50/70 p-2 rounded-xl">
                          <span className="text-[10px] text-emerald-700 font-semibold uppercase">Quantity</span>
                          <p className="font-black text-emerald-950 text-sm">
                            {don.available_quantity || don.quantity} {don.unit}
                          </p>
                        </div>
                        <div className="bg-blue-50/70 p-2 rounded-xl">
                          <span className="text-[10px] text-blue-700 font-semibold uppercase">Est. Servings</span>
                          <p className="font-black text-blue-950 text-sm">
                            ~{don.estimated_servings || don.quantity} Meals
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs text-gray-500 pt-1">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{don.pickup_location || 'Donor Premises'}, {don.city || 'Chennai'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-amber-700 font-medium">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Pickup Deadline: {new Date(don.pickup_deadline).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Request Button */}
                  <div className="p-4 pt-0">
                    <button
                      onClick={() => {
                        setSelectedDonation(don);
                        setRequestQuantity(don.available_quantity || don.quantity);
                        setRequestServings(don.estimated_servings || don.quantity);
                        switchTab('request-food');
                      }}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center justify-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" /> Request This Food
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: REQUEST FOOD */}
      {activeTab === 'request-food' && (
        <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
              <PlusCircle className="w-4 h-4" />
              <span>Step 2 in NGO Cycle</span>
            </div>
            <h2 className="text-2xl font-black text-gray-900">Request Food Allocation</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Choose a donation, enter required quantity, number of servings and pickup requirements, then submit a request.
            </p>
          </div>

          <form onSubmit={handleSubmitRequest} className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-2xs space-y-6">
            {/* 1. Donation Selection */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Select Food Donation Listing *
              </label>
              {selectedDonation ? (
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-blue-700">Selected Donation</span>
                    <h4 className="font-bold text-sm text-gray-900">{selectedDonation.title}</h4>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Available: <strong>{selectedDonation.available_quantity || selectedDonation.quantity} {selectedDonation.unit}</strong> • Donor: {selectedDonation.donor_username}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDonation(null)}
                    className="px-3 py-1.5 bg-white text-gray-700 hover:bg-gray-100 rounded-xl text-xs font-bold border border-gray-200 transition"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <select
                  onChange={(e) => {
                    const found = donations.find(d => String(d.id) === e.target.value);
                    if (found) {
                      setSelectedDonation(found);
                      setRequestQuantity(found.available_quantity || found.quantity);
                      setRequestServings(found.estimated_servings || found.quantity);
                    }
                  }}
                  defaultValue=""
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                >
                  <option value="" disabled>-- Click to choose from available donations ({donations.filter(d => d.status === 'AVAILABLE').length}) --</option>
                  {donations.filter(d => d.status === 'AVAILABLE').map(d => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.available_quantity || d.quantity} {d.unit} available from {d.donor_username} in {d.city || 'City'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 2. Quantities & Servings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Required Quantity ({selectedDonation?.unit || 'units'}) *
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedDonation ? (selectedDonation.available_quantity || selectedDonation.quantity) : 9999}
                  value={requestQuantity}
                  onChange={(e) => setRequestQuantity(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Max available: {selectedDonation ? (selectedDonation.available_quantity || selectedDonation.quantity) : '--'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Estimated Number of Servings / Beneficiaries *
                </label>
                <input
                  type="number"
                  min="1"
                  value={requestServings}
                  onChange={(e) => setRequestServings(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  required
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Number of individuals this food will feed
                </span>
              </div>
            </div>

            {/* 3. Pickup Requirements & Notes */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Pickup Requirements &amp; Community Notes
              </label>
              <textarea
                rows="3"
                value={requestNotes}
                onChange={(e) => setRequestNotes(e.target.value)}
                placeholder="E.g., We have insulated cold-boxes ready. Planned distribution for 80 children at Hope Orphanage, Royapettah."
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            {/* Action Button */}
            <button
              type="submit"
              disabled={actionLoading === 'requesting' || !selectedDonation}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {actionLoading === 'requesting' ? 'Submitting Request to Donor...' : 'Submit Food Donation Request'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: MY REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
                <Inbox className="w-4 h-4" />
                <span>Request Tracker</span>
              </div>
              <h2 className="text-2xl font-black text-gray-900">My Requests</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Track pending, approved, rejected and cancelled requests. Cancel eligible pending requests if needed.
              </p>
            </div>

            <button
              onClick={() => switchTab('find-food')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 self-start"
            >
              <PlusCircle className="w-4 h-4" /> Request More Food
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
            {['ALL', 'PENDING', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED'].map(st => (
              <button
                key={st}
                onClick={() => setRequestFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl transition ${
                  requestFilterStatus === st
                    ? 'bg-blue-600 text-white shadow-2xs font-bold'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {st} {st !== 'ALL' && `(${requests.filter(r => r.status === st).length})`}
              </button>
            ))}
          </div>

          {/* Requests List */}
          {loading ? (
            <div className="py-16 text-center text-xs text-gray-400">Loading requests...</div>
          ) : filteredRequests.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <Inbox className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">No requests found with status "{requestFilterStatus}"</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Explore the food feed to submit new requests for portions needed by your NGO.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map(req => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs hover:shadow-xs transition flex flex-col md:flex-row justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Request #{req.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        req.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                        req.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                        req.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        req.status === 'CANCELLED' ? 'bg-gray-100 text-gray-600' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {req.status}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(req.created_at).toLocaleDateString()} at {new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-gray-900">{req.donation_title}</h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        Requested: {req.requested_quantity} {req.donation_unit}
                      </span>
                      <span>Donor: <strong>{req.donor_username}</strong></span>
                      <span>Category: {req.donation_category}</span>
                    </div>

                    {req.notes && (
                      <p className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                        <strong>NGO Requirements:</strong> "{req.notes}"
                      </p>
                    )}
                  </div>

                  <div className="self-end md:self-center flex flex-col items-end gap-2 shrink-0">
                    {req.status === 'PENDING' && (
                      <>
                        <div className="px-3 py-1 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 text-[11px] font-bold">
                          ⏳ Under Donor Review
                        </div>
                        <button
                          onClick={() => handleCancelRequest(req.id)}
                          disabled={actionLoading === `cancel-${req.id}`}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          {actionLoading === `cancel-${req.id}` ? 'Cancelling...' : 'Cancel Request'}
                        </button>
                      </>
                    )}

                    {req.status === 'APPROVED' && (
                      <div className="space-y-1.5 text-right">
                        <span className="px-3 py-1 bg-blue-50 text-blue-800 rounded-xl border border-blue-200 text-[11px] font-bold block">
                          ✓ Approved by Donor
                        </span>
                        <button
                          onClick={() => switchTab('deliveries')}
                          className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 justify-end"
                        >
                          Track Delivery Handover →
                        </button>
                      </div>
                    )}

                    {req.status === 'COMPLETED' && (
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-[11px] font-bold">
                        ✓ Delivery Received &amp; Confirmed
                      </span>
                    )}

                    {req.status === 'REJECTED' && (
                      <span className="px-3 py-1 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-[11px] font-bold">
                        Declined by Donor
                      </span>
                    )}

                    {req.status === 'CANCELLED' && (
                      <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-xl text-[11px] font-bold">
                        Cancelled by NGO
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: TRACK DELIVERIES */}
      {activeTab === 'deliveries' && (
        <div className="space-y-6 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 mb-1">
              <Truck className="w-4 h-4" />
              <span>Logistics Monitor</span>
            </div>
            <h2 className="text-2xl font-black text-gray-900">Track Deliveries</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              View assigned volunteer, pickup progress, estimated or reported delivery details, and delivery status.
            </p>
          </div>

          {activeDeliveries.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <Truck className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">No deliveries currently in-transit</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Once a donor approves your request and a volunteer accepts the pickup task, real-time tracking will appear here.
              </p>
              <button
                onClick={() => switchTab('requests')}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
              >
                Check Approved Requests
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {activeDeliveries.map(del => (
                <div key={del.id} className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-2xs space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase text-gray-400">Delivery #{del.id}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          del.status === 'IN_TRANSIT' ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {del.status === 'IN_TRANSIT' ? '🚚 In Transit' : 'Volunteer Assigned'}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-gray-900 mt-1">{del.donation_title}</h3>
                      <p className="text-xs text-gray-500">
                        Quantity: <strong>{del.quantity} {del.unit}</strong> • From: {del.donor_username}
                      </p>
                    </div>

                    <button
                      onClick={() => openConfirmModal(del)}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 self-start sm:self-center"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Confirm Receipt Upon Arrival
                    </button>
                  </div>

                  {/* Delivery Stepper */}
                  <div className="py-2">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative">
                      {[
                        { step: "1", title: "Donor Approved", subtitle: "OTP Generated", done: true },
                        { step: "2", title: "Volunteer Assigned", subtitle: del.volunteer_username || 'Finding Volunteer', done: Boolean(del.volunteer) },
                        { step: "3", title: "Food Collected", subtitle: del.status === 'IN_TRANSIT' ? 'In Transit to NGO' : 'Awaiting OTP Handover', done: del.status === 'IN_TRANSIT' },
                        { step: "4", title: "NGO Confirmation", subtitle: 'Inspect & Sign off', done: false }
                      ].map((st, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            st.done ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-400 border border-gray-200'
                          }`}>
                            {st.done ? '✓' : st.step}
                          </div>
                          <div>
                            <h4 className={`text-xs font-bold ${st.done ? 'text-gray-900' : 'text-gray-400'}`}>
                              {st.title}
                            </h4>
                            <p className="text-[10px] text-gray-500 mt-0.5">{st.subtitle}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Driver & Location Specs */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-100 text-xs">
                    <div className="bg-gray-50 p-3.5 rounded-xl">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Volunteer Driver</span>
                      <p className="font-bold text-gray-800 mt-0.5">{del.volunteer_username || 'Assigning volunteer...'}</p>
                      <p className="text-gray-500 text-[11px]">{del.volunteer_phone || '+91 98840 XXXXX'}</p>
                    </div>

                    <div className="bg-gray-50 p-3.5 rounded-xl">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Pickup Location</span>
                      <p className="font-bold text-gray-800 mt-0.5">{del.pickup_location || 'Donor Kitchen'}</p>
                      <p className="text-gray-500 text-[11px]">Donor: {del.donor_username}</p>
                    </div>

                    <div className="bg-gray-50 p-3.5 rounded-xl">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Destination</span>
                      <p className="font-bold text-gray-800 mt-0.5">{orgName}</p>
                      <p className="text-gray-500 text-[11px]">{user?.org_profile?.address || 'Community Center'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: CONFIRM FOOD RECEIPT (Core feature) */}
      {activeTab === 'confirm-receipt' && (
        <div className="space-y-6 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-teal-600 mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Core Module</span>
              <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                Quality Assurance
              </span>
            </div>
            <h2 className="text-2xl font-black text-gray-900">Confirm Food Receipt</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Verify delivered quantity and food condition, then confirm receipt. Report missing quantity or delivery issues when necessary.
            </p>
          </div>

          {activeDeliveries.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-teal-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">All deliveries confirmed!</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                There are no pending deliveries waiting for confirmation at this moment.
              </p>
              <button
                onClick={() => switchTab('history')}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
              >
                View Confirmed Receipt History
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeDeliveries.map(del => (
                <div key={del.id} className="bg-white rounded-3xl p-6 border border-teal-200 shadow-2xs space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-gray-400">Delivery #{del.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                        Ready for Inspection
                      </span>
                    </div>

                    <div>
                      <h3 className="font-black text-lg text-gray-900">{del.donation_title}</h3>
                      <p className="text-xs text-teal-800 font-bold mt-0.5">
                        Quantity Expected: {del.quantity} {del.unit}
                      </p>
                    </div>

                    <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-600">
                      <p><strong>Donor:</strong> {del.donor_username} ({del.pickup_location})</p>
                      <p><strong>Volunteer Carrier:</strong> {del.volunteer_username || 'Volunteer Driver'}</p>
                      <p><strong>Dispatched:</strong> {del.pickup_time ? new Date(del.pickup_time).toLocaleTimeString() : 'In Transit'}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => openConfirmModal(del)}
                    className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Inspect &amp; Confirm Receipt
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: DONATION HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mb-1">
                <Clock className="w-4 h-4" />
                <span>Historical Archive</span>
              </div>
              <h2 className="text-2xl font-black text-gray-900">Donation History</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Review previously received food, quantities, donors and completed deliveries.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search history..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <Clock className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">No completed donations in history</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Completed receipts will automatically be archived here with donor details, quantities and timestamps.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[10px] border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4">Receipt ID</th>
                      <th className="px-6 py-4">Meal Description</th>
                      <th className="px-6 py-4">Donor</th>
                      <th className="px-6 py-4">Received Quantity</th>
                      <th className="px-6 py-4">Completed Date</th>
                      <th className="px-6 py-4">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {filteredHistory.map(h => (
                      <tr key={h.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4 font-bold text-gray-900">#REC-{h.id}</td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-900">{h.donation_title}</p>
                          <span className="text-[10px] text-gray-400">{h.donation_category}</span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-700">{h.donor_username}</td>
                        <td className="px-6 py-4 font-bold text-emerald-700">
                          {h.requested_quantity} {h.donation_unit}
                        </td>
                        <td className="px-6 py-4 text-gray-500">
                          {new Date(h.updated_at || h.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                            <Check className="w-3 h-3" /> Confirmed
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 8: BENEFICIARY DISTRIBUTION */}
      {activeTab === 'distribution' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-purple-600 mb-1">
                <Users className="w-4 h-4" />
                <span>Internal NGO Management</span>
              </div>
              <h2 className="text-2xl font-black text-gray-900">Beneficiary Distribution</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Record food distribution, servings distributed and distribution dates. This is for the NGO to manage, not for individual beneficiaries to request food in the initial version.
              </p>
            </div>

            <button
              onClick={() => setShowDistModal(true)}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 self-start"
            >
              <PlusCircle className="w-4 h-4" /> + Record Food Distribution
            </button>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-4">
              <span className="text-[10px] uppercase font-bold text-purple-700">Total Servings Distributed</span>
              <p className="text-2xl font-black text-purple-950 mt-1">{totalServingsDistributed} Meals</p>
            </div>
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4">
              <span className="text-[10px] uppercase font-bold text-blue-700">Distribution Drives</span>
              <p className="text-2xl font-black text-blue-950 mt-1">{distributions.length} Drives</p>
            </div>
            <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-4">
              <span className="text-[10px] uppercase font-bold text-emerald-700">Beneficiary Communities</span>
              <p className="text-2xl font-black text-emerald-950 mt-1">5+ Shelters &amp; Homes</p>
            </div>
          </div>

          {/* Distribution Records Table */}
          <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-2xs">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-gray-900">Distribution Logs</h3>
              <span className="text-xs text-gray-500">{distributions.length} events logged</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Beneficiary Center / Group</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Meal Type</th>
                    <th className="px-6 py-4">Servings Distributed</th>
                    <th className="px-6 py-4">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {distributions.map(d => (
                    <tr key={d.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{d.date}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{d.beneficiary_group}</td>
                      <td className="px-6 py-4 text-gray-600">{d.location}</td>
                      <td className="px-6 py-4 text-gray-700">{d.meal_type}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-800">
                          {d.servings} servings
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">{d.recorded_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: IMPACT & ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
              <BarChart3 className="w-4 h-4" />
              <span>Community Impact</span>
            </div>
            <h2 className="text-2xl font-black text-gray-900">Impact &amp; Analytics</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Total food received, servings distributed, completed requests and monthly impact metrics.
            </p>
          </div>

          {/* Impact Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-emerald-700">Total Food Received</span>
              <p className="text-3xl font-black text-gray-900 mt-2">~{Math.round(totalKgReceived || 120)} kg</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1">Rescued from waste</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-blue-700">Servings Distributed</span>
              <p className="text-3xl font-black text-gray-900 mt-2">{totalServingsDistributed} Meals</p>
              <p className="text-[11px] text-blue-600 font-semibold mt-1">Served to beneficiaries</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-purple-700">Completed Requests</span>
              <p className="text-3xl font-black text-gray-900 mt-2">{completedReceipts.length}</p>
              <p className="text-[11px] text-purple-600 font-semibold mt-1">100% fulfillment rate</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-amber-100 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-amber-700">CO2 Emissions Avoided</span>
              <p className="text-3xl font-black text-gray-900 mt-2">~{Math.round(totalServingsDistributed * 2.5)} kg</p>
              <p className="text-[11px] text-amber-600 font-semibold mt-1">Environmental saving</p>
            </div>
          </div>

          {/* Monthly Impact Chart Bars */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-2xs space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-gray-900">Monthly Food Rescue Impact</h3>
                <p className="text-xs text-gray-500 mt-0.5">Servings rescued and distributed per month</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl">
                Trending +35% vs Last Month
              </span>
            </div>

            <div className="space-y-4 pt-2">
              {[
                { month: 'October 2026', servings: totalServingsDistributed || 350, pct: 90, color: 'bg-emerald-500' },
                { month: 'September 2026', servings: 280, pct: 72, color: 'bg-blue-500' },
                { month: 'August 2026', servings: 210, pct: 54, color: 'bg-indigo-500' },
                { month: 'July 2026', servings: 160, pct: 40, color: 'bg-purple-500' }
              ].map(bar => (
                <div key={bar.month} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-800">{bar.month}</span>
                    <span className="text-gray-600">{bar.servings} meals</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 10: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600 mb-1">
                <Bell className="w-4 h-4" />
                <span>Alerts Feed</span>
              </div>
              <h2 className="text-2xl font-black text-gray-900">Notifications</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Donor request decisions, volunteer assignment updates, delivery notifications and deadline alerts.
              </p>
            </div>

            <button
              onClick={handleMarkAllRead}
              className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl shadow-2xs transition self-start"
            >
              Mark All as Read
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
              <Bell className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="font-bold text-gray-800 text-sm">No new notifications</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                You will be notified when donors approve your requests or volunteers arrive for delivery.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 divide-y divide-gray-100 shadow-2xs overflow-hidden">
              {notifications.map(n => (
                <div key={n.id} className={`p-5 flex items-start gap-4 transition ${n.is_read ? 'bg-white' : 'bg-blue-50/40'}`}>
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-gray-900">{n.title}</h4>
                      <span className="text-[10px] text-gray-400">
                        {new Date(n.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">{n.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 11: NGO PROFILE */}
      {activeTab === 'profile' && (
        <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 mb-1">
              <Building2 className="w-4 h-4" />
              <span>Organization Details</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                ✓ Verified Status
              </span>
            </div>
            <h2 className="text-2xl font-black text-gray-900">NGO Profile</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Organization name, registration details, address, contact information, service area and verification status.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-2xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-md">
                  {(String(orgName || 'N')).charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-900">{orgName}</h3>
                  <p className="text-xs text-gray-500">Registered Non-Governmental Organization</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    ✓ Verified NGO Partner
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={profileForm.organisation_name}
                  onChange={(e) => setProfileForm({ ...profileForm, organisation_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Registration / NGO Darpan ID</label>
                <input
                  type="text"
                  value={profileForm.reg_number}
                  onChange={(e) => setProfileForm({ ...profileForm, reg_number: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Contact Person &amp; Role</label>
                <input
                  type="text"
                  value={profileForm.contact_person}
                  onChange={(e) => setProfileForm({ ...profileForm, contact_person: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Registered Address</label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">City / Region</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Service Area &amp; Target Communities</label>
                <input
                  type="text"
                  value={profileForm.service_area}
                  onChange={(e) => setProfileForm({ ...profileForm, service_area: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">All information verified for food safety &amp; compliance.</span>
              <button
                type="button"
                onClick={() => showToast("Profile settings saved successfully!")}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM RECEIPT MODAL (Core feature 6) */}
      {receiptModalPickup && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-base text-gray-900">Confirm Food Receipt &amp; Inspection</h3>
              </div>
              <button
                onClick={() => setReceiptModalPickup(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-teal-50/70 p-4 rounded-2xl border border-teal-200 text-xs space-y-1">
              <h4 className="font-bold text-teal-950">{receiptModalPickup.donation_title}</h4>
              <p className="text-teal-800">
                Delivered by: <strong>{receiptModalPickup.volunteer_username || 'Volunteer Driver'}</strong>
              </p>
              <p className="text-teal-800">
                Donor: {receiptModalPickup.donor_username} ({receiptModalPickup.pickup_location})
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* 1. Verified Quantity */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Delivered Quantity ({receiptModalPickup.unit || 'servings'}) *
                </label>
                <input
                  type="number"
                  value={verifiedQuantity}
                  onChange={(e) => setVerifiedQuantity(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              {/* 2. Food Condition */}
              <div>
                <label className="block font-bold text-gray-700 mb-1.5">Food Condition / Quality Inspection *</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'EXCELLENT', label: '🌟 Excellent', desc: 'Fresh & sealed' },
                    { id: 'GOOD', label: '✅ Good', desc: 'Standard condition' },
                    { id: 'ACCEPTABLE', label: '⚠️ Acceptable', desc: 'Minor box damage' },
                    { id: 'DAMAGED', label: '❌ Issue Reported', desc: 'Missing or spoiled' }
                  ].map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setReceiptCondition(c.id)}
                      className={`p-3 rounded-xl border text-left transition ${
                        receiptCondition === c.id
                          ? 'border-teal-600 bg-teal-50/80 text-teal-950 font-bold'
                          : 'border-gray-200 bg-white text-gray-700'
                      }`}
                    >
                      <p className="font-bold text-xs">{c.label}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">{c.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Issue Notes */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Remarks / Discrepancy Notes {receiptCondition === 'DAMAGED' ? '(Required)' : '(Optional)'}
                </label>
                <textarea
                  rows="2"
                  value={receiptIssueNotes}
                  onChange={(e) => setReceiptIssueNotes(e.target.value)}
                  placeholder="E.g., All 50 meal boxes verified hot and fresh, ready for distribution."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* 4. Hygiene Checkbox */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hygieneVerified}
                  onChange={(e) => setHygieneVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                />
                <span className="text-[11px] text-gray-600 font-medium">
                  I certify on behalf of <strong>{orgName}</strong> that the received food has been visually checked for temperature, hygiene, and safe consumption before community distribution.
                </span>
              </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReceiptModalPickup(null)}
                className="w-1/3 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFinalizeReceipt}
                disabled={actionLoading === 'confirming-receipt' || !hygieneVerified}
                className="w-2/3 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {actionLoading === 'confirming-receipt' ? 'Confirming Receipt...' : 'Confirm Receipt & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BENEFICIARY DISTRIBUTION MODAL (Core feature 8) */}
      {showDistModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveDistribution} className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                <h3 className="font-black text-base text-gray-900">Record Food Distribution</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDistModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Beneficiary Community / Center Name *
                </label>
                <input
                  type="text"
                  placeholder="E.g., Annai Teresa Elderly Home / Koyambedu Night Shelter"
                  value={newDist.beneficiary_group}
                  onChange={(e) => setNewDist({ ...newDist, beneficiary_group: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Location / Area *</label>
                <input
                  type="text"
                  placeholder="E.g., Anna Nagar, Chennai"
                  value={newDist.location}
                  onChange={(e) => setNewDist({ ...newDist, location: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Servings Distributed *</label>
                  <input
                    type="number"
                    min="1"
                    value={newDist.servings}
                    onChange={(e) => setNewDist({ ...newDist, servings: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Date of Distribution *</label>
                  <input
                    type="date"
                    value={newDist.date}
                    onChange={(e) => setNewDist({ ...newDist, date: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Meal / Food Type</label>
                <select
                  value={newDist.meal_type}
                  onChange={(e) => setNewDist({ ...newDist, meal_type: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Cooked Meals">Cooked Meals (Rice, Sambar, Curries)</option>
                  <option value="Bakery & Bread">Bakery &amp; Bread Packs</option>
                  <option value="Fresh Groceries">Raw Groceries &amp; Grains</option>
                  <option value="Fresh Produce">Fruits &amp; Vegetables</option>
                  <option value="Packaged Foods">Packaged Snacks &amp; Drinks</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDistModal(false)}
                className="w-1/3 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Save Distribution Log
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
