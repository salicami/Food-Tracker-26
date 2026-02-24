import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import Logo from './Logo';
import {
  LayoutDashboard,
  Package,
  ArrowRightLeft,
  ShoppingCart,
  BookOpen,
  UtensilsCrossed,
  Users,
  FileText,
  User,
  LogOut,
  Menu,
  X,
  Upload,
  ClipboardList,
  ChefHat,
  ClipboardCheck,
  Store,
  Lightbulb,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'instructor'] },
  { to: '/provider', label: 'Mi panel', icon: Store, roles: ['proveedor'] },
  { to: '/products', label: 'Productos', icon: Package, roles: ['admin', 'instructor'] },
  { to: '/requests', label: 'Solicitudes', icon: ClipboardList, roles: ['admin', 'instructor'] },
  { to: '/inventory', label: 'Movimientos', icon: ArrowRightLeft, roles: ['admin', 'instructor'] },
  { to: '/menu-orders', label: 'Órdenes de menú', icon: ChefHat, roles: ['admin', 'instructor'] },
  { to: '/menu-proposals', label: 'Propuestas menú', icon: Lightbulb, roles: ['admin', 'instructor'] },
  { to: '/orders', label: 'Órdenes compra', icon: ShoppingCart, roles: ['admin', 'instructor', 'proveedor'] },
  { to: '/validations', label: 'Validaciones', icon: ClipboardCheck, roles: ['admin', 'instructor', 'aprendiz'] },
  { to: '/courses', label: 'Cursos', icon: BookOpen, roles: ['admin', 'instructor'] },
  { to: '/menus', label: 'Menús', icon: UtensilsCrossed, roles: ['admin', 'instructor', 'aprendiz'] },
  { to: '/users', label: 'Usuarios', icon: Users, roles: ['admin'] },
  { to: '/import', label: 'Importar datos', icon: Upload, roles: ['admin'] },
  { to: '/audit', label: 'Auditoría', icon: FileText, roles: ['admin'] },
];

export default function Layout({ children }) {
  const { role, profile, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filteredNav = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-cream-300 
                     flex flex-col transform transition-transform duration-200
                     ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-cream-200">
          <Logo size={36} />
          <div>
            <h1 className="font-semibold text-gray-800 text-sm">Food Tracker</h1>
            <p className="text-xs text-gray-400">SENA</p>
          </div>
          <button
            className="ml-auto lg:hidden text-gray-400"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {filteredNav.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-1 transition-colors
                  ${active
                    ? 'bg-brand-100 text-brand-700 font-medium'
                    : 'text-gray-600 hover:bg-cream-100'
                  }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="border-t border-cream-200 p-4">
          <Link
            to="/profile"
            className="flex items-center gap-3 mb-3 hover:bg-cream-100 rounded-lg p-2 -m-2 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-brand-200 flex items-center justify-center">
              <User size={14} className="text-brand-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">
                {profile?.displayName || 'Usuario'}
              </p>
              <p className="text-xs text-gray-400 capitalize">{role}</p>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-500 transition-colors w-full"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-cream-200">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-600">
            <Menu size={22} />
          </button>
          <Logo size={28} />
          <h1 className="font-semibold text-gray-800 text-sm">Food Tracker</h1>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-cream-50">
          {children}
        </main>
      </div>
    </div>
  );
}
