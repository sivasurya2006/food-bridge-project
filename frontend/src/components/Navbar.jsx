import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import {
  HeartHandshake, PlusCircle, LayoutDashboard, Truck,
  Building2, ShieldCheck, LogOut, Menu, X, Inbox,
  ChevronDown, CheckCircle2, Sparkles, Home, Utensils, Info, Shield, User, UserCog,
  Users, BarChart3, Bell, Settings, AlertTriangle, Clock
} from 'lucide-react';

export default function Navbar() {
  const { user, logout, demoLogin, isDonor, isNGO, isVolunteer, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [bottomSheetOpen, setBottomSheetOpen] = useState(false);
  const [demoDropdownOpen, setDemoDropdownOpen] = useState(false);

  const handleLogout = async () => {
    setMobileSidebarOpen(false);
    setBottomSheetOpen(false);
    await logout();
    navigate('/login');
  };

  const handleDemoSwitch = async (role) => {
    setDemoDropdownOpen(false);
    setMobileSidebarOpen(false);
    setBottomSheetOpen(false);
    const res = await demoLogin(role);
    if (res.success) {
      if (role === 'DONOR') navigate('/donor/dashboard');
      else if (role === 'NGO') navigate('/ngo/dashboard');
      else if (role === 'VOLUNTEER') navigate('/volunteer/dashboard');
      else if (role === 'ADMIN') navigate('/admin/dashboard');
    }
  };

  const isActive = (path) => {
    if (path === '/admin/dashboard') {
      return location.pathname === '/admin/dashboard' && (!location.search || location.search.includes('tab=dashboard'));
    }
    if (path.startsWith('/admin/')) {
      const tabName = path.replace('/admin/', '');
      return location.pathname === path || (location.pathname === '/admin/dashboard' && location.search.includes(`tab=${tabName}`));
    }
    if (path === '/donor/dashboard') {
      return (location.pathname === '/donor/dashboard' || location.pathname === '/donor') && (!location.search || location.search.includes('tab=dashboard'));
    }
    if (path.startsWith('/donor/')) {
      const tabName = path.replace('/donor/', '');
      return location.pathname === path || (location.pathname.startsWith('/donor') && location.search.includes(`tab=${tabName}`));
    }
    if (path === '/ngo/dashboard') {
      return (location.pathname === '/ngo/dashboard' || location.pathname === '/ngo') && (!location.search || location.search.includes('tab=dashboard'));
    }
    if (path.startsWith('/ngo/')) {
      const tabName = path.replace('/ngo/', '');
      return location.pathname === path || (location.pathname.startsWith('/ngo') && location.search.includes(`tab=${tabName}`));
    }
    if (path === '/volunteer/dashboard') {
      return (location.pathname === '/volunteer/dashboard' || location.pathname === '/volunteer') && (!location.search || location.search.includes('tab=dashboard'));
    }
    if (path.startsWith('/volunteer/')) {
      const tabName = path.replace('/volunteer/', '');
      return location.pathname === path || (location.pathname.startsWith('/volunteer') && (
        location.search.includes(`tab=${tabName}`) ||
        (tabName === 'tasks' && location.pathname === '/volunteer/tasks') ||
        (tabName === 'deliveries' && location.pathname === '/volunteer/my-tasks')
      ));
    }
    return location.pathname === path;
  };

  const closeMobile = () => {
    setMobileSidebarOpen(false);
    setBottomSheetOpen(false);
  };

  // Close mobile menus on route changes
  useEffect(() => {
    setMobileSidebarOpen(false);
    setBottomSheetOpen(false);
    setDemoDropdownOpen(false);
  }, [location.pathname, location.search]);

  // Prevent background scrolling when mobile drawer or bottom sheet is open
  useEffect(() => {
    if (mobileSidebarOpen || bottomSheetOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileSidebarOpen, bottomSheetOpen]);

  // Handle Escape key to close mobile overlays
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileSidebarOpen(false);
        setBottomSheetOpen(false);
        setDemoDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navItemClass = (path) => `
    flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all
    ${
      isActive(path)
        ? (isAdmin
            ? 'bg-purple-700 text-white shadow-sm shadow-purple-700/30 font-bold'
            : isNGO
            ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-bold'
            : isVolunteer
            ? 'bg-amber-600 text-white shadow-sm shadow-amber-600/30 font-bold'
            : 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 font-bold')
        : (isAdmin
            ? 'text-gray-600 hover:text-purple-800 hover:bg-purple-50/70'
            : isNGO
            ? 'text-gray-600 hover:text-blue-800 hover:bg-blue-50/70'
            : isVolunteer
            ? 'text-gray-600 hover:text-amber-800 hover:bg-amber-50/70'
            : 'text-gray-600 hover:text-emerald-700 hover:bg-emerald-50/70')
    }
  `;

  // 5 Primary Instagram / Spotify style Bottom Tabs
  const instagramTabs = useMemo(() => {
    if (isAdmin) {
      return [
        { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/admin/users', label: 'Users', icon: Users },
        { path: '/admin/donations', label: 'Donations', icon: Utensils, isCenterAction: true },
        { path: '/admin/ngos', label: 'NGOs', icon: ShieldCheck, badge: 'New' },
        { isMenuTrigger: true, label: 'More', icon: Menu },
      ];
    }
    if (isDonor) {
      return [
        { path: '/donor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/donor/donations', label: 'Donations', icon: Utensils },
        { path: '/donor/create', label: 'Donate', icon: PlusCircle, isCenterAction: true },
        { path: '/donor/requests', label: 'Requests', icon: Inbox },
        { isMenuTrigger: true, label: 'More', icon: Menu },
      ];
    }
    if (isNGO) {
      return [
        { path: '/ngo/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/ngo/find', label: 'Find Food', icon: Utensils },
        { path: '/ngo/request', label: 'Request', icon: PlusCircle, isCenterAction: true },
        { path: '/ngo/deliveries', label: 'Deliveries', icon: Truck },
        { isMenuTrigger: true, label: 'More', icon: Menu },
      ];
    }
    if (isVolunteer) {
      return [
        { path: '/volunteer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/volunteer/tasks', label: 'Find Tasks', icon: Utensils, isCenterAction: true },
        { path: '/volunteer/deliveries', label: 'Deliveries', icon: Truck },
        { path: '/volunteer/schedule', label: 'Schedule', icon: Clock },
        { isMenuTrigger: true, label: 'More', icon: Menu },
      ];
    }
    // Guest
    return [
      { path: '/home', label: 'Home', icon: Home },
      { path: '/donations', label: 'Explore', icon: Utensils },
      { path: '/how-it-works', label: 'How Works', icon: Info },
      { path: '/safety', label: 'Safety', icon: Shield },
      { path: '/login', label: 'Sign In', icon: User },
    ];
  }, [isAdmin, isDonor, isNGO, isVolunteer]);

  const isMoreActive = useMemo(() => {
    if (isDonor) {
      return ['/donor/pickups', '/donor/history', '/donor/analytics', '/donor/notifications', '/donor/profile'].some(p => isActive(p));
    }
    if (isNGO) {
      return ['/ngo/receipts', '/ngo/history', '/ngo/distribution', '/ngo/analytics', '/ngo/notifications', '/ngo/profile'].some(p => isActive(p));
    }
    if (isVolunteer) {
      return ['/volunteer/impact', '/volunteer/profile'].some(p => isActive(p));
    }
    if (isAdmin) {
      return ['/admin/deliveries', '/admin/complaints', '/admin/analytics', '/admin/notifications', '/admin/settings'].some(p => isActive(p));
    }
    return false;
  }, [location.pathname, location.search, isDonor, isNGO, isVolunteer, isAdmin]);

  const roleTitle = isAdmin
    ? 'Admin Control Center'
    : isNGO
    ? 'NGO Control Center'
    : isVolunteer
    ? 'Volunteer Transport Hub'
    : isDonor
    ? 'Donor Control Center'
    : 'FoodBridge Menu';

  const profileLink = isDonor
    ? '/donor/profile'
    : isAdmin
    ? '/admin/settings'
    : isNGO
    ? '/ngo/profile'
    : isVolunteer
    ? '/volunteer/profile'
    : '/profile';


  // Mobile Bottom Navigation item list for the current role (All buttons at the bottom)
  const bottomNavItems = useMemo(() => {
    if (isAdmin) {
      return [
        { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/admin/users', label: 'Users', icon: Users },
        { path: '/admin/ngos', label: 'NGOs', icon: ShieldCheck, badge: 'New' },
        { path: '/admin/donations', label: 'Donations', icon: Utensils },
        { path: '/admin/deliveries', label: 'Deliveries', icon: Truck },
        { path: '/admin/complaints', label: 'Reports', icon: AlertTriangle },
        { path: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        { path: '/admin/notifications', label: 'Alerts', icon: Bell },
        { path: '/admin/settings', label: 'Settings', icon: Settings },
        { isLogout: true, label: 'Logout', icon: LogOut },
      ];
    }
    if (isDonor) {
      return [
        { path: '/donor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/donor/create', label: 'Create', icon: PlusCircle, badge: 'Core' },
        { path: '/donor/donations', label: 'Donations', icon: Utensils },
        { path: '/donor/requests', label: 'Requests', icon: Inbox },
        { path: '/donor/pickups', label: 'Pickups', icon: Truck },
        { path: '/donor/history', label: 'History', icon: Clock },
        { path: '/donor/analytics', label: 'Impact', icon: BarChart3 },
        { path: '/donor/notifications', label: 'Alerts', icon: Bell },
        { path: '/donor/profile', label: 'Profile', icon: User },
        { isLogout: true, label: 'Logout', icon: LogOut },
      ];
    }
    if (isNGO) {
      return [
        { path: '/ngo/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/ngo/find', label: 'Find Food', icon: Utensils, badge: 'Core' },
        { path: '/ngo/request', label: 'Request', icon: PlusCircle },
        { path: '/ngo/requests', label: 'Requests', icon: Inbox },
        { path: '/ngo/deliveries', label: 'Deliveries', icon: Truck },
        { path: '/ngo/receipts', label: 'Receipts', icon: CheckCircle2, badge: 'Core' },
        { path: '/ngo/history', label: 'History', icon: Clock },
        { path: '/ngo/distribution', label: 'Distribute', icon: Users },
        { path: '/ngo/analytics', label: 'Impact', icon: BarChart3 },
        { path: '/ngo/notifications', label: 'Alerts', icon: Bell },
        { path: '/ngo/profile', label: 'Profile', icon: Building2 },
        { isLogout: true, label: 'Logout', icon: LogOut },
      ];
    }
    if (isVolunteer) {
      return [
        { path: '/volunteer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/volunteer/tasks', label: 'Find Tasks', icon: Utensils, badge: 'Open' },
        { path: '/volunteer/deliveries', label: 'Deliveries', icon: Truck },
        { path: '/volunteer/schedule', label: 'Schedule', icon: Clock },
        { path: '/volunteer/impact', label: 'Impact', icon: BarChart3 },
        { path: '/volunteer/profile', label: 'Profile', icon: User },
        { isLogout: true, label: 'Logout', icon: LogOut },
      ];
    }
    // Guest / Public items
    return [
      { path: '/home', label: 'Home', icon: Home },
      { path: '/donations', label: 'Explore', icon: Utensils },
      { path: '/how-it-works', label: 'How Works', icon: Info },
      { path: '/safety', label: 'Safety', icon: Shield },
      { path: '/login', label: 'Sign In', icon: User },
    ];
  }, [isAdmin, isDonor, isNGO, isVolunteer]);

  const mobileActiveStyle = isAdmin
    ? 'bg-purple-700 text-white font-bold shadow-sm shadow-purple-700/40'
    : isNGO
    ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/40'
    : isVolunteer
    ? 'bg-amber-600 text-white font-bold shadow-sm shadow-amber-600/40'
    : 'bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-600/40';

  // Sidebar internal content used for both Desktop and Mobile Drawer
  const SidebarContent = ({ isMobileDrawer = false }) => (
    <div className="flex flex-col h-full justify-between p-4 sm:p-5 text-left pb-8 sm:pb-5">
      {/* Top brand + Navigation Links */}
      <div className="space-y-6">
        {/* Brand Logo & Mobile Close Button */}
        <div className="flex items-center justify-between gap-2">
          <Link
            to={user ? (isAdmin ? '/admin/dashboard' : isDonor ? '/donor/dashboard' : isNGO ? '/ngo/dashboard' : isVolunteer ? '/volunteer/dashboard' : '/home') : '/login'}
            onClick={closeMobile}
            className="flex items-center gap-3 group px-1 min-w-0"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform shrink-0">
              <HeartHandshake className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xl sm:text-2xl text-gray-900 tracking-tight leading-none">
                  Food<span className="text-emerald-600">Bridge</span>
                </span>
                <span className="text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Rescue
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium tracking-wide mt-0.5 truncate">
                Surplus Food Rescue
              </p>
            </div>
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={closeMobile}
              className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-gray-600 flex items-center justify-center transition cursor-pointer shrink-0"
              aria-label="Close Navigation Sidebar"
              title="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* User Role Card */}
        {user && (
          <Link
            to={isDonor ? '/donor/profile' : isAdmin ? '/admin/settings' : isNGO ? '/ngo/profile' : isVolunteer ? '/volunteer/profile' : '/profile'}
            onClick={closeMobile}
            className={`p-3 bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 ${isAdmin ? 'hover:border-purple-300' : 'hover:border-emerald-300'} rounded-2xl flex items-center gap-3 transition group`}
            title="Click to view & edit your profile"
          >
            <div className={`w-10 h-10 rounded-xl overflow-hidden ${isAdmin ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-emerald-100 text-emerald-800 border-emerald-300'} font-black text-sm flex items-center justify-center border shrink-0`}>
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="uppercase">{user.username.slice(0, 2)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-bold text-gray-900 truncate ${isAdmin ? 'group-hover:text-purple-700' : 'group-hover:text-emerald-700'} transition-colors`}>
                {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user.username}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  isAdmin ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                  isNGO ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                  isVolunteer ? 'bg-teal-100 text-teal-800 border border-teal-200' :
                  'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {user.role}
                </span>
                <span className={`text-[10px] text-gray-400 ${isAdmin ? 'group-hover:text-purple-600' : 'group-hover:text-emerald-600'} transition-colors font-medium`}>
                  • Profile
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Navigation Sections */}
        <div className="space-y-4">
          {isAdmin ? (
            /* Dedicated Admin Navigation: EXACT 10 MODULES */
            <div>
              <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider text-purple-700 uppercase">
                Admin Control Center
              </div>
              <nav className="space-y-1">
                {/* 1. Dashboard */}
                <Link to="/admin/dashboard" onClick={closeMobile} className={navItemClass('/admin/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>1. Dashboard</span>
                </Link>

                {/* 2. User Management */}
                <Link to="/admin/users" onClick={closeMobile} className={navItemClass('/admin/users')}>
                  <Users className="w-4 h-4 shrink-0" />
                  <span>2. User Management</span>
                </Link>

                {/* 3. NGO Verification */}
                <Link to="/admin/ngos" onClick={closeMobile} className={navItemClass('/admin/ngos')}>
                  <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">3. NGO Verification</span>
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded-full">New</span>
                </Link>

                {/* 4. Food Donations */}
                <Link to="/admin/donations" onClick={closeMobile} className={navItemClass('/admin/donations')}>
                  <Utensils className="w-4 h-4 shrink-0" />
                  <span>4. Food Donations</span>
                </Link>

                {/* 5. Requests & Deliveries */}
                <Link to="/admin/deliveries" onClick={closeMobile} className={navItemClass('/admin/deliveries')}>
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>5. Requests &amp; Deliveries</span>
                </Link>

                {/* 6. Reports & Complaints */}
                <Link to="/admin/complaints" onClick={closeMobile} className={navItemClass('/admin/complaints')}>
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>6. Reports &amp; Complaints</span>
                </Link>

                {/* 7. Analytics & Reports */}
                <Link to="/admin/analytics" onClick={closeMobile} className={navItemClass('/admin/analytics')}>
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>7. Analytics &amp; Reports</span>
                </Link>

                {/* 8. Notifications */}
                <Link to="/admin/notifications" onClick={closeMobile} className={navItemClass('/admin/notifications')}>
                  <Bell className="w-4 h-4 shrink-0" />
                  <span>8. Notifications</span>
                </Link>

                {/* 9. Settings */}
                <Link to="/admin/settings" onClick={closeMobile} className={navItemClass('/admin/settings')}>
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>9. Settings</span>
                </Link>

                {/* 10. Logout */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>10. Logout</span>
                </button>
              </nav>
            </div>
          ) : isDonor ? (
            /* Dedicated Donor Navigation: EXACT 10 MODULES */
            <div>
              <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                Donor Control Center
              </div>
              <nav className="space-y-1">
                {/* 1. Dashboard / Overview */}
                <Link to="/donor/dashboard" onClick={closeMobile} className={navItemClass('/donor/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>1. Dashboard</span>
                </Link>

                {/* 2. Create Food Donation */}
                <Link to="/donor/create" onClick={closeMobile} className={navItemClass('/donor/create')}>
                  <PlusCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">2. Create Food Donation</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">Core</span>
                </Link>

                {/* 3. My Donations */}
                <Link to="/donor/donations" onClick={closeMobile} className={navItemClass('/donor/donations')}>
                  <Utensils className="w-4 h-4 shrink-0" />
                  <span>3. My Donations</span>
                </Link>

                {/* 4. NGO Requests */}
                <Link to="/donor/requests" onClick={closeMobile} className={navItemClass('/donor/requests')}>
                  <Inbox className="w-4 h-4 shrink-0 text-amber-600" />
                  <span className="flex-1">4. NGO Requests</span>
                </Link>

                {/* 5. Pickup & Delivery Tracking */}
                <Link to="/donor/pickups" onClick={closeMobile} className={navItemClass('/donor/pickups')}>
                  <Truck className="w-4 h-4 shrink-0 text-blue-600" />
                  <span className="flex-1">5. Pickup &amp; Delivery</span>
                </Link>

                {/* 6. Donation History */}
                <Link to="/donor/history" onClick={closeMobile} className={navItemClass('/donor/history')}>
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>6. Donation History</span>
                </Link>

                {/* 7. Impact & Analytics */}
                <Link to="/donor/analytics" onClick={closeMobile} className={navItemClass('/donor/analytics')}>
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>7. Impact &amp; Analytics</span>
                </Link>

                {/* 8. Notifications */}
                <Link to="/donor/notifications" onClick={closeMobile} className={navItemClass('/donor/notifications')}>
                  <Bell className="w-4 h-4 shrink-0" />
                  <span>8. Notifications</span>
                </Link>

                {/* 9. My Profile */}
                <Link to="/donor/profile" onClick={closeMobile} className={navItemClass('/donor/profile')}>
                  <User className="w-4 h-4 shrink-0" />
                  <span>9. My Profile</span>
                </Link>

                {/* 10. Logout */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>10. Logout</span>
                </button>
              </nav>
            </div>
          ) : isNGO ? (
            /* Dedicated NGO Navigation: EXACT 12 MODULES */
            <div>
              <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider text-blue-700 uppercase">
                NGO Control Center
              </div>
              <nav className="space-y-1">
                {/* 1. Dashboard / Overview */}
                <Link to="/ngo/dashboard" onClick={closeMobile} className={navItemClass('/ngo/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>1. Dashboard / Overview</span>
                </Link>

                {/* 2. Find Food Donations */}
                <Link to="/ngo/find" onClick={closeMobile} className={navItemClass('/ngo/find')}>
                  <Utensils className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">2. Find Food Donations</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">Core</span>
                </Link>

                {/* 3. Request Food */}
                <Link to="/ngo/request" onClick={closeMobile} className={navItemClass('/ngo/request')}>
                  <PlusCircle className="w-4 h-4 shrink-0 text-blue-600" />
                  <span>3. Request Food</span>
                </Link>

                {/* 4. My Requests */}
                <Link to="/ngo/requests" onClick={closeMobile} className={navItemClass('/ngo/requests')}>
                  <Inbox className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>4. My Requests</span>
                </Link>

                {/* 5. Track Deliveries */}
                <Link to="/ngo/deliveries" onClick={closeMobile} className={navItemClass('/ngo/deliveries')}>
                  <Truck className="w-4 h-4 shrink-0 text-indigo-600" />
                  <span>5. Track Deliveries</span>
                </Link>

                {/* 6. Confirm Food Receipt */}
                <Link to="/ngo/receipts" onClick={closeMobile} className={navItemClass('/ngo/receipts')}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">6. Confirm Food Receipt</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">Core</span>
                </Link>

                {/* 7. Donation History */}
                <Link to="/ngo/history" onClick={closeMobile} className={navItemClass('/ngo/history')}>
                  <Clock className="w-4 h-4 shrink-0 text-slate-600" />
                  <span>7. Donation History</span>
                </Link>

                {/* 8. Beneficiary Distribution */}
                <Link to="/ngo/distribution" onClick={closeMobile} className={navItemClass('/ngo/distribution')}>
                  <Users className="w-4 h-4 shrink-0 text-teal-600" />
                  <span>8. Beneficiary Distribution</span>
                </Link>

                {/* 9. Impact & Analytics */}
                <Link to="/ngo/analytics" onClick={closeMobile} className={navItemClass('/ngo/analytics')}>
                  <BarChart3 className="w-4 h-4 shrink-0 text-purple-600" />
                  <span>9. Impact &amp; Analytics</span>
                </Link>

                {/* 10. Notifications */}
                <Link to="/ngo/notifications" onClick={closeMobile} className={navItemClass('/ngo/notifications')}>
                  <Bell className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>10. Notifications</span>
                </Link>

                {/* 11. NGO Profile */}
                <Link to="/ngo/profile" onClick={closeMobile} className={navItemClass('/ngo/profile')}>
                  <Building2 className="w-4 h-4 shrink-0 text-blue-700" />
                  <span>11. NGO Profile</span>
                </Link>

                {/* 12. Logout */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>12. Logout</span>
                </button>
              </nav>
            </div>
          ) : isVolunteer ? (
            /* Dedicated Volunteer Navigation: EXACT 6 MODULES */
            <div>
              <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider text-amber-700 uppercase">
                Volunteer Transport Hub
              </div>
              <nav className="space-y-1">
                {/* 1. Dashboard */}
                <Link to="/volunteer/dashboard" onClick={closeMobile} className={navItemClass('/volunteer/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>1. Dashboard</span>
                </Link>

                {/* 2. Find Pickup Tasks */}
                <Link to="/volunteer/tasks" onClick={closeMobile} className={navItemClass('/volunteer/tasks')}>
                  <Utensils className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">2. Find Pickup Tasks</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">Open</span>
                </Link>

                {/* 3. My Deliveries */}
                <Link to="/volunteer/deliveries" onClick={closeMobile} className={navItemClass('/volunteer/deliveries')}>
                  <Truck className="w-4 h-4 shrink-0 text-blue-600" />
                  <span>3. My Deliveries</span>
                </Link>

                {/* 4. Schedule & Availability */}
                <Link to="/volunteer/schedule" onClick={closeMobile} className={navItemClass('/volunteer/schedule')}>
                  <Clock className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>4. Schedule &amp; Availability</span>
                </Link>

                {/* 5. My Impact */}
                <Link to="/volunteer/impact" onClick={closeMobile} className={navItemClass('/volunteer/impact')}>
                  <BarChart3 className="w-4 h-4 shrink-0 text-purple-600" />
                  <span>5. My Impact</span>
                </Link>

                {/* 6. My Profile */}
                <Link to="/volunteer/profile" onClick={closeMobile} className={navItemClass('/volunteer/profile')}>
                  <User className="w-4 h-4 shrink-0 text-teal-600" />
                  <span>6. My Profile</span>
                </Link>

                {/* 7. Logout */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>Logout</span>
                </button>
              </nav>
            </div>
          ) : (
            /* Standard Navigation for Public / Unauthenticated Users */
            <>
              {/* Main Public Exploration */}
              <div>
                <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                  Main Menu
                </div>
                <nav className="space-y-1">
                  <Link to="/home" onClick={closeMobile} className={navItemClass('/home')}>
                    <Home className="w-4 h-4 shrink-0" />
                    <span>Home</span>
                  </Link>
                  <Link to="/donations" onClick={closeMobile} className={navItemClass('/donations')}>
                    <Utensils className="w-4 h-4 shrink-0" />
                    <span>Explore Food</span>
                  </Link>
                  <Link to="/how-it-works" onClick={closeMobile} className={navItemClass('/how-it-works')}>
                    <Info className="w-4 h-4 shrink-0" />
                    <span>How It Works</span>
                  </Link>
                  <Link to="/safety" onClick={closeMobile} className={navItemClass('/safety')}>
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>Safety Guidelines</span>
                  </Link>
                </nav>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Controls: Demo Switcher + Notifications + Logout */}
      {user ? (
        <div className="pt-4 border-t border-gray-200 space-y-3">
          {/* Demo Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
              className="w-full flex items-center justify-between text-xs font-semibold px-3 py-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Demo Switcher</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>

            {demoDropdownOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-1.5 z-50 space-y-0.5">
                <div className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Switch Demo Account
                </div>
                <button
                  onClick={() => handleDemoSwitch('DONOR')}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between"
                >
                  <span>🏨 Donor (sakthivel)</span>
                  {isDonor && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
                <button
                  onClick={() => handleDemoSwitch('NGO')}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between"
                >
                  <span>🤝 Hope NGO (rajagurushri)</span>
                  {isNGO && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
                <button
                  onClick={() => handleDemoSwitch('VOLUNTEER')}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between"
                >
                  <span>🚴 Volunteer (prajin)</span>
                  {isVolunteer && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
                <button
                  onClick={() => handleDemoSwitch('ADMIN')}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between"
                >
                  <span>🛡️ Platform Admin</span>
                  {isAdmin && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
              </div>
            )}
          </div>

          {/* Action Row: Notifications & Logout */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center justify-start">
              <NotificationDropdown />
            </div>

            <button
              onClick={handleLogout}
              className="flex-1 py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition border border-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pt-4 border-t border-gray-200">
          <Link
            to="/login"
            onClick={closeMobile}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
          >
            <User className="w-4 h-4" />
            <span>Sign In to FoodBridge</span>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════
          DESKTOP: Fixed Vertical Sidebar on the LEFT
      ══════════════════════════════════════════════════════════════ */}
      <aside 
        aria-label="Desktop Sidebar Navigation"
        className="hidden md:flex flex-col fixed top-0 left-0 bottom-0 w-64 lg:w-72 bg-white border-r border-gray-200 z-40 overflow-y-auto overscroll-contain"
      >
        <SidebarContent isMobileDrawer={false} />
      </aside>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE: Collapsible Slide-in Sidebar Drawer
      ══════════════════════════════════════════════════════════════ */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-all duration-300 ${
          mobileSidebarOpen ? 'visible' : 'invisible pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Sidebar Drawer"
      >
        {/* Dark Backdrop Overlay */}
        <div
          className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
            mobileSidebarOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />

        {/* Slide-in Drawer Container */}
        <aside
          className={`fixed top-0 left-0 bottom-0 w-[84vw] max-w-xs sm:w-80 bg-white z-50 shadow-2xl flex flex-col h-full overflow-y-auto overscroll-contain transform transition-transform duration-300 ease-out safe-area-bottom ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SidebarContent isMobileDrawer={true} />
        </aside>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE: Top Header Bar (when on mobile viewports)
      ══════════════════════════════════════════════════════════════ */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 px-3 sm:px-4 h-14 flex items-center justify-between gap-2 overflow-x-hidden">
        {/* Left: Hamburger Menu Button + Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="w-9 h-9 rounded-xl text-gray-700 hover:text-emerald-700 hover:bg-emerald-50 active:bg-emerald-100 flex items-center justify-center transition shrink-0 cursor-pointer"
            aria-label="Open Navigation Sidebar Menu"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to={user ? (isAdmin ? '/admin/dashboard' : isDonor ? '/donor/dashboard' : isNGO ? '/ngo/dashboard' : isVolunteer ? '/volunteer/dashboard' : '/home') : '/login'}
            onClick={closeMobile}
            className="flex items-center gap-1.5 sm:gap-2 shrink-0 group"
            aria-label="FoodBridge Platform Home"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
              <HeartHandshake className="w-4.5 h-4.5" />
            </div>
            <span className="font-black text-base sm:text-lg text-gray-900 tracking-tight leading-none">
              Food<span className="text-emerald-600">Bridge</span>
            </span>
          </Link>
        </div>

        {/* Right side: Quick Demo Switcher + Notifications + Profile Icon */}
        {user ? (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Demo Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
                className="h-8 px-2 sm:px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-900 border border-amber-200 flex items-center gap-1 text-[11px] font-bold transition cursor-pointer"
                title="Quick Demo Role Switch"
                aria-label="Open Demo Account Switcher"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="hidden sm:inline">Demo</span>
              </button>

              {demoDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 p-1.5 z-50 space-y-0.5 animate-fade-in">
                  <div className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Switch Demo Account
                  </div>
                  <button
                    onClick={() => handleDemoSwitch('DONOR')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between cursor-pointer"
                  >
                    <span>🏨 Donor</span>
                    {isDonor && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('NGO')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between cursor-pointer"
                  >
                    <span>🤝 NGO</span>
                    {isNGO && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('VOLUNTEER')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between cursor-pointer"
                  >
                    <span>🚴 Volunteer</span>
                    {isVolunteer && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('ADMIN')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg flex items-center justify-between cursor-pointer"
                  >
                    <span>🛡️ Platform Admin</span>
                    {isAdmin && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                </div>
              )}
            </div>

            <NotificationDropdown />

            <Link
              to={profileLink}
              onClick={closeMobile}
              className="w-8 h-8 rounded-xl overflow-hidden bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-300 hover:ring-2 hover:ring-emerald-400 transition shrink-0"
              title="My Profile"
              aria-label="View and Edit Profile"
            >
              {user.avatar ? (
                <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" width="32" height="32" loading="lazy" />
              ) : (
                <span className="uppercase">{user.username.slice(0, 2)}</span>
              )}
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              onClick={closeMobile}
              className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-xs"
            >
              Sign In
            </Link>
          </div>
        )}
      </header>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE: Fixed Instagram / Spotify Style Bottom Bar
      ══════════════════════════════════════════════════════════════ */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] px-2 py-1 safe-area-bottom"
      >
        <div className="flex items-center justify-around w-full max-w-lg mx-auto">
          {instagramTabs.map((tab, idx) => {
            // Center elevated action button (like Instagram '+' create post button)
            if (tab.isCenterAction) {
              const active = isActive(tab.path);
              const Icon = tab.icon;
              const centerGradient = isAdmin
                ? 'from-purple-700 to-indigo-600 shadow-purple-600/30'
                : isNGO
                ? 'from-blue-600 to-indigo-500 shadow-blue-600/30'
                : isVolunteer
                ? 'from-amber-600 to-orange-500 shadow-amber-600/30'
                : 'from-emerald-600 to-teal-500 shadow-emerald-600/30';

              return (
                <Link
                  key={tab.path}
                  to={tab.path}
                  onClick={closeMobile}
                  aria-label={tab.label}
                  className="relative -top-3.5 flex flex-col items-center justify-center group shrink-0 px-2 min-h-[44px]"
                >
                  <div
                    className={`w-11 h-11 rounded-full bg-gradient-to-tr ${centerGradient} text-white flex items-center justify-center shadow-lg group-hover:scale-105 active:scale-95 transition-all ${
                      active ? 'ring-3 ring-emerald-200' : ''
                    }`}
                  >
                    <Icon className="w-5.5 h-5.5 stroke-[2.3]" />
                  </div>
                  <span
                    className={`text-[10px] font-bold mt-0.5 tracking-tight ${
                      active
                        ? (isAdmin ? 'text-purple-700' : isNGO ? 'text-blue-700' : isVolunteer ? 'text-amber-700' : 'text-emerald-700')
                        : 'text-gray-600'
                    }`}
                  >
                    {tab.label}
                  </span>
                </Link>
              );
            }

            // More / Menu button that triggers Mobile Sidebar Drawer
            if (tab.isMenuTrigger) {
              const active = mobileSidebarOpen || bottomSheetOpen || isMoreActive;
              const Icon = tab.icon;

              return (
                <button
                  key="bottom-more-trigger"
                  type="button"
                  onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
                  aria-label="Open Navigation Sidebar Menu"
                  className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition text-center cursor-pointer min-h-[44px] ${
                    active
                      ? (isAdmin
                          ? 'text-purple-700 font-bold'
                          : isNGO
                          ? 'text-blue-700 font-bold'
                          : isVolunteer
                          ? 'text-amber-700 font-bold'
                          : 'text-emerald-700 font-bold')
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                  title="All Features Menu"
                >
                  <div className="relative">
                    <Icon className="w-5 h-5 mb-0.5" />
                    {isMoreActive && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>
                  <span className="text-[10px] font-semibold tracking-tight truncate max-w-[60px] block">
                    {tab.label}
                  </span>
                </button>
              );
            }

            // Regular navigation button
            const active = isActive(tab.path);
            const Icon = tab.icon;

            return (
              <Link
                key={tab.path || idx}
                to={tab.path}
                onClick={closeMobile}
                aria-label={tab.label}
                className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition text-center min-h-[44px] ${
                  active
                    ? (isAdmin
                        ? 'text-purple-700 font-bold'
                        : isNGO
                        ? 'text-blue-700 font-bold'
                        : isVolunteer
                        ? 'text-amber-700 font-bold'
                        : 'text-emerald-700 font-bold')
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 mb-0.5 ${active ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                  {tab.badge && (
                    <span className="absolute -top-1 -right-2 px-1 py-0 text-[8px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                      {tab.badge}
                    </span>
                  )}
                  {active && (
                    <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                      isAdmin ? 'bg-purple-700' : isNGO ? 'bg-blue-600' : isVolunteer ? 'bg-amber-600' : 'bg-emerald-600'
                    }`} />
                  )}
                </div>
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[64px] block mt-0.5">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════
          INSTAGRAM / SPOTIFY BOTTOM SHEET (Slides UP from the BOTTOM)
      ══════════════════════════════════════════════════════════════ */}
      {bottomSheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
          {/* Dark Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => setBottomSheetOpen(false)}
          />

          {/* Bottom Sheet Modal Container */}
          <div className="relative bg-white rounded-t-3xl shadow-2xl max-h-[85vh] overflow-y-auto z-10 p-4 sm:p-5 space-y-4 animate-slide-up pb-8 safe-area-bottom">
            {/* Top Drag Indicator Handle */}
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto" />

            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs ${
                  isAdmin ? 'bg-purple-700' : isNGO ? 'bg-blue-600' : isVolunteer ? 'bg-amber-600' : 'bg-emerald-600'
                }`}>
                  <HeartHandshake className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-gray-900 tracking-tight">
                    {roleTitle}
                  </h3>
                  <p className="text-[11px] text-gray-400 font-medium">All Navigation Modules</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBottomSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Profile Card */}
            {user && (
              <Link
                to={profileLink}
                onClick={() => setBottomSheetOpen(false)}
                className="p-3 bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 rounded-2xl flex items-center gap-3 transition"
              >
                <div className={`w-10 h-10 rounded-xl overflow-hidden ${
                  isAdmin ? 'bg-purple-100 text-purple-800 border-purple-300' : isNGO ? 'bg-blue-100 text-blue-800 border-blue-300' : isVolunteer ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                } font-black text-sm flex items-center justify-center border shrink-0`}>
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    <span className="uppercase">{user.username.slice(0, 2)}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-gray-900 truncate">
                    {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user.username}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.2 rounded-full ${
                      isAdmin ? 'bg-purple-100 text-purple-800' : isNGO ? 'bg-blue-100 text-blue-800' : isVolunteer ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {user.role}
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium">• View Profile</span>
                  </div>
                </div>
              </Link>
            )}

            {/* All Modules Grid in Bottom Sheet */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[48vh] overflow-y-auto pr-1">
              {bottomNavItems.map((item, idx) => {
                if (item.isLogout) return null;
                const active = isActive(item.path);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.path || idx}
                    to={item.path}
                    onClick={() => setBottomSheetOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? (isAdmin
                            ? 'bg-purple-700 text-white font-bold shadow-xs'
                            : isNGO
                            ? 'bg-blue-600 text-white font-bold shadow-xs'
                            : isVolunteer
                            ? 'bg-amber-600 text-white font-bold shadow-xs'
                            : 'bg-emerald-600 text-white font-bold shadow-xs')
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Bottom Actions: Logout Button */}
            <div className="pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setBottomSheetOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition border border-rose-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-600" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
