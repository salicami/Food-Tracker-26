import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './stores/authStore';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ConsentModal from './components/ConsentModal';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import Logo from './components/Logo';
import { ROLE_HOME } from './utils/constants';

import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductRequests from './pages/ProductRequests';
import Inventory from './pages/Inventory';
import MenuOrders from './pages/MenuOrders';
import MenuProposals from './pages/MenuProposals';
import PurchaseOrders from './pages/PurchaseOrders';
import ReceptionValidations from './pages/ReceptionValidations';
import Courses from './pages/Courses';
import Menus from './pages/Menus';
import Users from './pages/Users';
import AuditLog from './pages/AuditLog';
import Profile from './pages/Profile';
import DataImport from './pages/DataImport';
import PrivacyPolicy from './pages/PrivacyPolicy';
import ProviderDashboard from './pages/ProviderDashboard';

function RoleRedirect() {
  const { role } = useAuthStore();
  const home = ROLE_HOME[role] || '/profile';
  return <Navigate to={home} replace />;
}

export default function App() {
  const { init, user, loading, profileReady } = useAuthStore();

  useEffect(() => {
    const unsubscribe = init();
    return () => unsubscribe();
  }, [init]);

  // Wait until BOTH auth AND profile are resolved (blank screen fix)
  if (loading || (user && !profileReady)) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream-100">
        <div className="text-center">
          <Logo size={48} className="mx-auto mb-3 animate-pulse" />
          <p className="text-sm text-gray-400">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          {user && <ConsentModal />}
          <Routes>
            {/* Public: Landing + Login */}
            <Route path="/landing" element={user ? <RoleRedirect /> : <LandingPage />} />
            <Route path="/login" element={user ? <RoleRedirect /> : <Login />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />

            {/* Admin + Instructor */}
            <Route path="/" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><Dashboard /></Layout></ProtectedRoute>} />
            <Route path="/products" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><Products /></Layout></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><ProductRequests /></Layout></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><Inventory /></Layout></ProtectedRoute>} />
            <Route path="/menu-orders" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><MenuOrders /></Layout></ProtectedRoute>} />
            <Route path="/courses" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><Courses /></Layout></ProtectedRoute>} />

            {/* Admin + Instructor: menu proposals */}
            <Route path="/menu-proposals" element={<ProtectedRoute roles={['admin', 'instructor']}><Layout><MenuProposals /></Layout></ProtectedRoute>} />

            {/* Admin + Instructor + Proveedor */}
            <Route path="/orders" element={<ProtectedRoute roles={['admin', 'instructor', 'proveedor']}><Layout><PurchaseOrders /></Layout></ProtectedRoute>} />

            {/* Validations: admin + instructor + aprendiz */}
            <Route path="/validations" element={<ProtectedRoute roles={['admin', 'instructor', 'aprendiz']}><Layout><ReceptionValidations /></Layout></ProtectedRoute>} />

            {/* Menus: all except proveedor */}
            <Route path="/menus" element={<ProtectedRoute roles={['admin', 'instructor', 'aprendiz']}><Layout><Menus /></Layout></ProtectedRoute>} />

            {/* Provider */}
            <Route path="/provider" element={<ProtectedRoute roles={['proveedor']}><Layout><ProviderDashboard /></Layout></ProtectedRoute>} />

            {/* Admin only */}
            <Route path="/users" element={<ProtectedRoute roles={['admin']}><Layout><Users /></Layout></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute roles={['admin']}><Layout><AuditLog /></Layout></ProtectedRoute>} />
            <Route path="/import" element={<ProtectedRoute roles={['admin']}><Layout><DataImport /></Layout></ProtectedRoute>} />

            {/* All authenticated */}
            <Route path="/profile" element={<ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>} />

            {/* Fallback: unauthenticated → landing, authenticated → role home */}
            <Route path="*" element={user ? <RoleRedirect /> : <Navigate to="/landing" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
