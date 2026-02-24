import { Navigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { ROLE_HOME } from '../utils/constants';

export default function ProtectedRoute({ children, roles }) {
  const { user, role, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream-50">
        <div className="animate-pulse text-brand-500 font-medium">Cargando...</div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // If role not allowed, redirect to role's home page (not "/")
  if (roles && !roles.includes(role)) {
    const home = ROLE_HOME[role] || '/profile';
    return <Navigate to={home} replace />;
  }

  return children;
}
