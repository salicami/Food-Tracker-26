import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import { db } from '../firebase';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import PageHeader from '../components/PageHeader';
import StockBadge from '../components/StockBadge';
import { formatDate, formatNumber, MOVEMENT_TYPES, ROLES } from '../utils/constants';
import {
  Package, AlertTriangle, ShoppingCart, ArrowRightLeft,
  Users, ClipboardList, ChefHat, ClipboardCheck,
} from 'lucide-react';

export default function Dashboard() {
  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), where('active', '==', true)),
    ['products']
  );
  const { data: recentMovements } = useFirestoreQuery(
    query(collection(db, 'inventory_movements'), orderBy('createdAt', 'desc'), limit(10)),
    ['movements']
  );
  const { data: pendingOrders } = useFirestoreQuery(
    query(collection(db, 'purchase_orders'), where('status', '==', 'pending_admin')),
    ['pending-orders']
  );
  const { data: users } = useFirestoreQuery(
    query(collection(db, 'users'), orderBy('createdAt', 'desc')),
    ['users-dashboard']
  );
  const { data: pendingRequests } = useFirestoreQuery(
    query(collection(db, 'product_requests'), where('status', '==', 'pendiente')),
    ['pending-requests']
  );
  const { data: pendingValidations } = useFirestoreQuery(
    query(collection(db, 'reception_validations'), where('status', 'in', ['pendiente_instructor', 'pendiente_admin'])),
    ['pending-validations']
  );

  const stats = useMemo(() => {
    const lowStock = products.filter((p) => p.currentStock <= p.minStock);
    const outOfStock = products.filter((p) => p.currentStock <= 0);
    const usersByRole = {};
    users.forEach((u) => { usersByRole[u.role] = (usersByRole[u.role] || 0) + 1; });
    return {
      totalProducts: products.length,
      lowStock: lowStock.length,
      outOfStock: outOfStock.length,
      pendingOrders: pendingOrders.length,
      lowStockItems: lowStock.slice(0, 8),
      usersByRole,
      totalUsers: users.length,
    };
  }, [products, pendingOrders, users]);

  const cards = [
    { label: 'Productos activos', value: stats.totalProducts, icon: Package, color: 'bg-brand-100 text-brand-700', to: '/products' },
    { label: 'Stock bajo', value: stats.lowStock, icon: AlertTriangle, color: 'bg-yellow-100 text-yellow-700', to: '/products' },
    { label: 'Agotados', value: stats.outOfStock, icon: Package, color: 'bg-red-100 text-red-700', to: '/products' },
    { label: 'Órdenes pendientes', value: stats.pendingOrders, icon: ShoppingCart, color: 'bg-blue-100 text-blue-700', to: '/orders' },
    { label: 'Solicitudes pendientes', value: pendingRequests.length, icon: ClipboardList, color: 'bg-purple-100 text-purple-700', to: '/requests' },
    { label: 'Validaciones', value: pendingValidations.length, icon: ClipboardCheck, color: 'bg-orange-100 text-orange-700', to: '/validations' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Resumen del sistema" />

      {/* Stat cards — clickable */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to} className="card flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.color}`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-800">{c.value}</p>
                <p className="text-xs text-gray-500">{c.label}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Users by role — click-through to user management */}
      <div className="card mb-6">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Users size={16} className="text-brand-500" />
          Perfiles del sistema
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(ROLES).map(([key, val]) => (
            <Link
              key={key}
              to={`/users?role=${key}`}
              className="border border-cream-200 rounded-xl p-4 hover:bg-cream-50 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className={val.color}>{val.label}</span>
                <span className="text-xl font-semibold text-gray-800">{stats.usersByRole[key] || 0}</span>
              </div>
              <p className="text-xs text-gray-400">Clic para gestionar</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Low stock */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <AlertTriangle size={16} className="text-yellow-500" />
            Productos con stock bajo
          </h3>
          {stats.lowStockItems.length === 0 ? (
            <p className="text-sm text-gray-400">Todo el inventario está en orden.</p>
          ) : (
            <div className="space-y-2">
              {stats.lowStockItems.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b border-cream-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{p.name}</p>
                    <p className="text-xs text-gray-400">{formatNumber(p.currentStock)} / {formatNumber(p.minStock)} {p.unit}</p>
                  </div>
                  <StockBadge current={p.currentStock} min={p.minStock} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent movements */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <ArrowRightLeft size={16} className="text-brand-500" />
            Movimientos recientes
          </h3>
          {recentMovements.length === 0 ? (
            <p className="text-sm text-gray-400">Sin movimientos recientes.</p>
          ) : (
            <div className="space-y-2">
              {recentMovements.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2 border-b border-cream-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{m.productName}</p>
                    <p className="text-xs text-gray-400">{formatDate(m.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium ${MOVEMENT_TYPES[m.type]?.color || ''}`}>
                      {m.type === 'entrada' ? '+' : m.type === 'salida' ? '-' : '='}{' '}
                      {formatNumber(m.quantity)} {m.unit}
                    </p>
                    <p className="text-xs text-gray-400">{m.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
