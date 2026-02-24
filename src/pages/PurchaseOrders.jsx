import { useState } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { saveOrder, updateOrderStatus } from '../services/orderService';
import { exportOrdersXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatCurrency, formatNumber, ORDER_STATUS } from '../utils/constants';
import { Plus, Eye, ChevronRight, XCircle, Download, GitBranch } from 'lucide-react';

const ADMIN_TRANSITIONS = {
  pending_admin: ['approved_admin', 'cancelled'],
  accepted_vendor: ['active_for_validation', 'cancelled'],
};

export default function PurchaseOrders() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: orders } = useFirestoreQuery(
    query(collection(db, 'purchase_orders'), orderBy('createdAt', 'desc')),
    ['orders']
  );

  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), where('active', '==', true)),
    ['products-for-orders']
  );

  const { data: suppliers } = useFirestoreQuery(
    isAdmin ? query(collection(db, 'users'), where('role', '==', 'proveedor')) : null,
    ['suppliers', isAdmin]
  );

  const [modal, setModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ supplierId: '', items: [{ productId: '', productName: '', quantity: 0, unitCost: 0 }] });

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { productId: '', productName: '', quantity: 0, unitCost: 0 }] }));
  const updateItem = (idx, field, value) => {
    setForm((f) => {
      const items = [...f.items]; items[idx] = { ...items[idx], [field]: value };
      if (field === 'productId') { const p = products.find((x) => x.id === value); items[idx].productName = p?.name || ''; items[idx].unitCost = p?.cost || 0; }
      return { ...f, items };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const sup = (suppliers || []).find((s) => s.id === form.supplierId);
      await saveOrder({ ...form, supplierName: sup?.displayName || 'N/A' }, user);
      setModal(false);
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleTransition = async (orderId, newStatus) => {
    setSaving(true);
    try { await updateOrderStatus({ orderId, status: newStatus }, user); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const nextTransitions = (status) => ADMIN_TRANSITIONS[status] || [];

  // State machine step indicator
  const StepBadge = ({ status }) => {
    const s = ORDER_STATUS[status];
    return <span className={s?.color}>{s?.label || status}</span>;
  };

  const columns = [
    { key: 'supplierName', label: 'Proveedor', render: (r) => (
      <div>
        <span className="font-medium text-gray-800">{r.supplierName}</span>
        {r.isSubOrder && <span className="ml-2 badge-blue text-xs"><GitBranch size={10} className="inline" /> Sub</span>}
      </div>
    )},
    { key: 'items', label: 'Items', render: (r) => r.items?.length || 0 },
    { key: 'totalEstimated', label: 'Total est.', render: (r) => formatCurrency(r.totalEstimated) },
    { key: 'deliveryDate', label: 'Entrega', render: (r) => formatDate(r.deliveryDate) },
    { key: 'status', label: 'Estado', render: (r) => <StepBadge status={r.status} /> },
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    { key: 'actions', label: '', render: (r) => (
      <div className="flex gap-1">
        <button onClick={() => { setSelected(r); setViewModal(true); }} className="text-gray-400 hover:text-brand-600"><Eye size={16} /></button>
        {isAdmin && nextTransitions(r.status).map((ns) => ns !== 'cancelled' && (
          <button key={ns} onClick={() => handleTransition(r.id, ns)} disabled={saving}
            className="text-gray-400 hover:text-blue-600" title={ORDER_STATUS[ns]?.label}>
            <ChevronRight size={16} />
          </button>
        ))}
        {isAdmin && nextTransitions(r.status).includes('cancelled') && (
          <button onClick={() => { if (confirm('¿Cancelar?')) handleTransition(r.id, 'cancelled'); }}
            className="text-gray-400 hover:text-red-500"><XCircle size={16} /></button>
        )}
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader title="Órdenes de Compra" subtitle={`${orders.length} órdenes`}>
        <button onClick={() => exportOrdersXLSX(orders, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
        {isAdmin && <button onClick={() => { setForm({ supplierId: '', items: [{ productId: '', productName: '', quantity: 0, unitCost: 0 }] }); setModal(true); }} className="btn-primary btn-sm"><Plus size={16} /> Nueva orden</button>}
      </PageHeader>

      {/* Pipeline summary */}
      {isAdmin && (
        <div className="flex flex-wrap gap-3 mb-6">
          {Object.entries(ORDER_STATUS).map(([key, val]) => {
            const count = orders.filter((o) => o.status === key).length;
            if (!count) return null;
            return <span key={key} className={`${val.color} text-xs`}>{val.label}: {count}</span>;
          })}
        </div>
      )}

      <DataTable columns={columns} data={orders} searchField="supplierName" searchPlaceholder="Buscar proveedor..."
        filters={[{ key: 'status', label: 'Estado', options: Object.entries(ORDER_STATUS).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="No hay órdenes" />

      {/* Create */}
      {isAdmin && (
        <Modal open={modal} onClose={() => setModal(false)} title="Nueva orden de compra (Pendiente Admin)" wide>
          <div className="space-y-4">
            <div><label>Proveedor</label>
              <select value={form.supplierId} onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))} className="w-full">
                <option value="">Seleccionar...</option>
                {(suppliers || []).map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}
              </select>
            </div>
            <div><label>Productos</label>
              {form.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 mb-2">
                  <select value={item.productId} onChange={(e) => updateItem(idx, 'productId', e.target.value)} className="flex-1">
                    <option value="">Producto...</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input type="number" min="0" placeholder="Cant." value={item.quantity || ''} onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} className="w-24" />
                  <input type="number" min="0" placeholder="Costo" value={item.unitCost || ''} onChange={(e) => updateItem(idx, 'unitCost', Number(e.target.value))} className="w-28" />
                  {form.items.length > 1 && <button onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))} className="text-red-400 px-2">✕</button>}
                </div>
              ))}
              <button onClick={addItem} className="text-brand-600 text-sm hover:underline mt-1">+ Agregar</button>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.supplierId} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Crear (Pendiente)'}</button>
            </div>
          </div>
        </Modal>
      )}

      {/* View */}
      <Modal open={viewModal} onClose={() => setViewModal(false)} title="Detalle de orden" wide>
        {selected && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Proveedor:</span> {selected.supplierName}</div>
              <div><span className="text-gray-500">Estado:</span> <StepBadge status={selected.status} /></div>
              <div><span className="text-gray-500">Creada:</span> {formatDate(selected.createdAt)}</div>
              <div><span className="text-gray-500">Entrega:</span> {formatDate(selected.deliveryDate)}</div>
              <div><span className="text-gray-500">Total:</span> {formatCurrency(selected.totalEstimated)}</div>
              {selected.isSubOrder && <div><span className="text-gray-500">Sub-orden de:</span> <span className="font-mono text-xs">{selected.parentOrderId?.slice(0, 8)}</span></div>}
            </div>
            <table className="table-base mt-4"><thead><tr><th>Producto</th><th>Cantidad</th><th>Costo unit.</th><th>Subtotal</th></tr></thead>
              <tbody>{selected.items?.map((item, i) => <tr key={i}><td>{item.productName}</td><td>{formatNumber(item.quantity)}</td><td>{formatCurrency(item.unitCost)}</td><td>{formatCurrency(item.quantity * item.unitCost)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
