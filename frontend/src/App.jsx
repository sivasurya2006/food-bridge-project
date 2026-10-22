import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy-loaded routes for code-splitting and instant initial page load
const Login = lazy(() => import('./pages/public/Login'));
const Register = lazy(() => import('./pages/public/Register'));
const Home = lazy(() => import('./pages/public/Home'));
const ExploreDonations = lazy(() => import('./pages/public/ExploreDonations'));
const DonationDetail = lazy(() => import('./pages/public/DonationDetail'));
const HowItWorks = lazy(() => import('./pages/public/HowItWorks'));
const SafetyGuidelines = lazy(() => import('./pages/public/SafetyGuidelines'));

// Role Dashboards & Pages
const DonorDashboard = lazy(() => import('./pages/donor/DonorDashboard'));
const CreateDonation = lazy(() => import('./pages/donor/CreateDonation'));
const IncomingRequests = lazy(() => import('./pages/donor/IncomingRequests'));

const NgoDashboard = lazy(() => import('./pages/ngo/NgoDashboard'));
const NgoRequests = lazy(() => import('./pages/ngo/NgoRequests'));

const VolunteerDashboard = lazy(() => import('./pages/volunteer/VolunteerDashboard'));
const AvailableTasks = lazy(() => import('./pages/volunteer/AvailableTasks'));
const MyVolunteerTasks = lazy(() => import('./pages/volunteer/MyVolunteerTasks'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));
const Profile = lazy(() => import('./pages/public/Profile'));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3 p-8 animate-pulse">
      <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600">
        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="text-xs font-semibold text-slate-400">Loading FoodBridge...</p>
    </div>
  );
}

// Entry router component for '/'
function InitialEntry() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-gray-500">Loading FoodBridge...</p>
      </div>
    );
  }

  // If already authenticated, route straight to role dashboard
  if (user) {
    if (user.role === 'DONOR') return <Navigate to="/donor/dashboard" replace />;
    if (user.role === 'NGO') return <Navigate to="/ngo/dashboard" replace />;
    if (user.role === 'VOLUNTEER') return <Navigate to="/volunteer/dashboard" replace />;
    if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  }

  // First-time or unauthenticated entry -> Login page
  return <Login />;
}

// Hides Navbar + Footer on login / register screens
function AppLayout({ children }) {
  const location = useLocation();
  const hideChrome = ['/', '/login', '/register'].includes(location.pathname);

  if (hideChrome) {
    return (
      <div className="min-h-screen bg-slate-50/50 text-slate-800 antialiased selection:bg-emerald-500 selection:text-white">
        <main>{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 antialiased selection:bg-emerald-500 selection:text-white overflow-x-hidden">
      {/* Left Sidebar Navigation */}
      <Navbar />

      {/* Main Content Area on the Right (offset by sidebar width on desktop) */}
      <div className="md:pl-64 lg:pl-72 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden">
        <main className="flex-1 pb-20 md:pb-0 w-full max-w-full">{children}</main>
        <Footer />
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-xl mx-auto my-12 bg-white rounded-3xl border border-rose-200 shadow-xl space-y-4 text-left">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xl">
            ⚠️
          </div>
          <h2 className="text-xl font-bold text-gray-900">Application Error</h2>
          <p className="text-xs text-gray-500">A frontend rendering issue was caught:</p>
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-mono whitespace-pre-wrap">
            {this.state.error?.message || String(this.state.error)}
          </div>
          <button
            onClick={() => {
              localStorage.removeItem('foodbridge_token');
              window.location.href = '/login';
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
          >
            Clear Session &amp; Return to Login
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <AppLayout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
            {/* Initial Website Entry: Login page for unauthenticated users, Role Dashboard for authenticated */}
            <Route path="/" element={<InitialEntry />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
              
              {/* Public Platform Exploration */}
              <Route path="/home" element={<Home />} />
              <Route path="/donations" element={<ExploreDonations />} />
              <Route path="/donations/:id" element={<DonationDetail />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/safety" element={<SafetyGuidelines />} />

              {/* Protected Donor Routes: EXACT 10 MODULES */}
              <Route
                path="/donor"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/create"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="create" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/donations"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="donations" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/requests"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="requests" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/incoming-requests"
                element={<Navigate to="/donor/requests" replace />}
              />
              <Route
                path="/donor/pickups"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="pickups" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/history"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="history" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/analytics"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="analytics" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/notifications"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="notifications" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/profile"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'ADMIN']}>
                    <DonorDashboard defaultTab="profile" />
                  </ProtectedRoute>
                }
              />

              {/* Protected NGO Routes: EXACT 12 MODULES */}
              <Route
                path="/ngo"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/find"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="find" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/find-food"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="find" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/request"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="request" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/request-food"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="request" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/requests"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="requests" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/deliveries"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="deliveries" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/receipts"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="receipts" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/confirm-receipt"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="receipts" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/history"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="history" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/distribution"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="distribution" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/analytics"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="analytics" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/notifications"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="notifications" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/profile"
                element={
                  <ProtectedRoute allowedRoles={['NGO', 'ADMIN']}>
                    <NgoDashboard defaultTab="profile" />
                  </ProtectedRoute>
                }
              />

              {/* Protected Volunteer Routes: EXACT 6 MODULES */}
              <Route
                path="/volunteer"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/tasks"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="tasks" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/find"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="tasks" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/deliveries"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="deliveries" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/my-tasks"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="deliveries" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/schedule"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="schedule" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/impact"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="impact" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/profile"
                element={
                  <ProtectedRoute allowedRoles={['VOLUNTEER', 'ADMIN']}>
                    <VolunteerDashboard defaultTab="profile" />
                  </ProtectedRoute>
                }
              />

              {/* Protected Admin Routes */}
              {/* Protected Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="dashboard" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="users" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/ngos"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="ngos" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/donations"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="donations" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/deliveries"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="deliveries" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/complaints"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="complaints" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="analytics" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="notifications" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard defaultTab="settings" />
                  </ProtectedRoute>
                }
              />
              {/* Universal User Profile Route */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['DONOR', 'NGO', 'VOLUNTEER', 'ADMIN']}>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/profile"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={<Navigate to="/admin/dashboard" replace />}
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          </AppLayout>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}
