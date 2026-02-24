import { useState } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { providerAcceptOrder, providerModifyOrder } from '../services/orderService';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { formatDate, formatCurrency, formatNumber, ORDER_STATUS, isSunday } from '../utils/constants';
import { ShoppingCart, Check, Edit3, DollarSign, AlertTriangle, Calendar } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

export default function ProviderDashboard() {
  const { user, profile } = useAuthStore();

  // Provider only sees approved_admin+ orders assigned to them (enforced by rules)
  const { data: myOrders } = useFirestoreQuery(
    user ? query(collection(db, 'purchase_orders'), where('supplierId', '==', user.uid), orderBy('createdAt', 'desc')) : null,
    ['provider-orders', user?.uid]
  );

  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), where('active', '==', true)),
    ['provider-products']
  );

  const [modifyModal, setModifyModal] = useState(false);
  const [priceModal, setPriceModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [modItems, setModItems] = useState([]);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [priceEdits, setPriceEdits] = useState({});
  const [saving, setSaving] = useState(false);

  const pendingOrders = myOrders.filter((o) => o.status === 'approved_admin');
  const activeOrders = myOrders.filter((o) => ['accepted_vendor','active_for_validation','validated'].includes(o.status));

  // Get max datetime for delivery (48 hours from now)
  const maxDelivery = () => {
    const d = new Date(); d.setHours(d.getHours() + 48);
    return d.toISOString().slice(0, 16);
  };
  const minDelivery = () => new Date().toISOString().slice(0, 16);

  const handleAccept = async (order) => {
    if (!deliveryDate) { alert('Ingrese fecha de entrega (máx. 48 horas).'); return; }
    setSaving(true);
    try { await providerAcceptOrder(order.id, deliveryDate, user); setDeliveryDate(''); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const openModify = (order) => {
    setSelected(order);
    setModItems(order.items.map((i) => ({ ...i })));
    setDeliveryDate('');
    setModifyModal(true);
  };

  const handleModify = async () => {
    if (!deliveryDate) { alert('Ingrese fecha de entrega.'); return; }
    setSaving(true);
    try { await providerModifyOrder(selected.id, modItems, deliveryDate, user); setModifyModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleSavePrices = async () => {
    setSaving(true);
    try {
      for (const [productId, cost] of Object.entries(priceEdits)) {
        if (cost !== undefined && cost !== null && cost !== '') {
          await updateDoc(doc(db, 'products', productId), {
            cost: Number(cost), updatedAt: serverTimestamp(), updatedBy: user.uid,
          });
        }
      }
      setPriceModal(false); setPriceEdits({});
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const sunday = isSunday();

  return (
    <div>
      <PageHeader title={`Bienvenido, ${profile?.displayName || 'Proveedor'}`} subtitle="Panel de proveedor" />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <div className="card flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-yellow-100 text-yellow-700"><ShoppingCart size={20} /></div>
          <div><p className="text-2xl font-semibold text-gray-800">{pendingOrders.length}</p><p className="text-xs text-gray-500">Por aceptar</p></div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-green-100 text-green-700"><Check size={20} /></div>
          <div><p className="text-2xl font-semibold text-gray-800">{activeOrders.length}</p><p className="text-xs text-gray-500">En proceso</p></div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-100 text-blue-700"><DollarSign size={20} /></div>
          <div>
            <button onClick={() => setPriceModal(true)} disabled={!sunday}
              className={`text-sm font-medium ${sunday ? 'text-blue-600 hover:underline' : 'text-gray-400'}`}>
              {sunday ? 'Editar precios' : 'Solo domingos'}
            </button>
            <p className="text-xs text-gray-400">Gestión de precios</p>
          </div>
        </div>
      </div>

      {/* Pending orders to accept */}
      <div className="card mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Órdenes por aceptar</h3>
        {pendingOrders.length === 0 ? <p className="text-sm text-gray-400">No hay órdenes pendientes.</p> : (
          <div className="space-y-4">
            {pendingOrders.map((order) => (
              <div key={order.id} className="border border-cream-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-medium text-gray-800">Orden #{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-gray-500">{formatDate(order.createdAt)} · {formatCurrency(order.totalEstimated)}</p>
                  </div>
                </div>
                <table className="table-base mb-3">
                  <thead><tr><th>Producto</th><th>Cantidad</th><th>Costo unit.</th></tr></thead>
                  <tbody>{order.items?.map((item, i) => <tr key={i}><td>{item.productName}</td><td>{formatNumber(item.quantity)}</td><td>{formatCurrency(item.unitCost)}</td></tr>)}</tbody>
                </table>
                <div className="flex items-end gap-3 pt-3 border-t border-cream-100">
                  <div className="flex-1">
                    <label className="flex items-center gap-1 text-xs"><Calendar size={12} /> Fecha de entrega (máx. 48h)</label>
                    <input type="datetime-local" min={minDelivery()} max={maxDelivery()} value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)} className="w-full text-sm" />
                  </div>
                  <button onClick={() => handleAccept(order)} disabled={saving || !deliveryDate} className="btn-primary btn-sm"><Check size={14} /> Aceptar</button>
                  <button onClick={() => openModify(order)} disabled={saving} className="btn-secondary btn-sm"><Edit3 size={14} /> Modificar</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div className="card">
        <h3 className="font-semibold text-gray-800 mb-4">Historial</h3>
        {myOrders.length === 0 ? <p className="text-sm text-gray-400">Sin órdenes.</p> : (
          <div className="overflow-x-auto"><table className="table-base">
            <thead><tr><th>ID</th><th>Fecha</th><th>Entrega</th><th>Items</th><th>Total</th><th>Estado</th></tr></thead>
            <tbody>{myOrders.map((o) => <tr key={o.id}>
              <td className="font-mono text-xs">{o.id.slice(0, 8)}</td>
              <td className="text-xs">{formatDate(o.createdAt)}</td>
              <td className="text-xs">{formatDate(o.deliveryDate)}</td>
              <td>{o.items?.length || 0}</td>
              <td>{formatCurrency(o.totalEstimated)}</td>
              <td><span className={ORDER_STATUS[o.status]?.color}>{ORDER_STATUS[o.status]?.label || o.status}</span></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>

      {/* Modify modal */}
      <Modal open={modifyModal} onClose={() => setModifyModal(false)} title="Modificar orden" wide>
        <div className="space-y-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex gap-2">
            <AlertTriangle size={16} className="text-yellow-600 shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-800">Solo puede reducir cantidades. El remanente se enviará como sub-orden.</p>
          </div>
          {modItems.map((item, idx) => (
            <div key={idx} className="flex items-center gap-4 py-2 border-b border-cream-100">
              <span className="flex-1 text-sm font-medium">{item.productName}</span>
              <span className="text-xs text-gray-400">Original: {formatNumber(selected?.items?.[idx]?.quantity)}</span>
              <input type="number" min="0" max={selected?.items?.[idx]?.quantity || 0}
                value={item.quantity} onChange={(e) => {
                  const c = [...modItems];
                  c[idx] = { ...c[idx], quantity: Math.min(Number(e.target.value), selected?.items?.[idx]?.quantity || 0) };
                  setModItems(c);
                }} className="w-24" />
            </div>
          ))}
          <div><label className="flex items-center gap-1 text-xs"><Calendar size={12} /> Fecha de entrega (máx. 48h)</label>
            <input type="datetime-local" min={minDelivery()} max={maxDelivery()} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
            <button onClick={() => setModifyModal(false)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleModify} disabled={saving || !deliveryDate} className="btn-primary btn-sm">{saving ? 'Procesando...' : 'Confirmar'}</button>
          </div>
        </div>
      </Modal>

      {/* Price modal */}
      <Modal open={priceModal} onClose={() => setPriceModal(false)} title="Editar precios (solo domingos)" wide>
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="flex items-center gap-4 py-2 border-b border-cream-100">
              <span className="flex-1 text-sm font-medium">{p.name}</span>
              <span className="text-xs text-gray-400">Actual: {formatCurrency(p.cost)}</span>
              <input type="number" min="0" placeholder="Nuevo" value={priceEdits[p.id] ?? ''}
                onChange={(e) => setPriceEdits((prev) => ({ ...prev, [p.id]: e.target.value }))} className="w-32" />
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
            <button onClick={() => setPriceModal(false)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleSavePrices} disabled={saving || !sunday} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
