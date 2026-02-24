import { useState } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { updateStock, adminStockOverride } from '../services/inventoryService';
import { exportMovementsXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber, MOVEMENT_TYPES } from '../utils/constants';
import { Plus, Download, AlertTriangle, Shield } from 'lucide-react';

export default function Inventory() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: movements } = useFirestoreQuery(
    query(collection(db, 'inventory_movements'), orderBy('createdAt', 'desc')),
    ['movements']
  );

  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), where('active', '==', true), orderBy('name')),
    ['products-for-inventory']
  );

  const [modal, setModal] = useState(false);
  const [overrideModal, setOverrideModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ productId: '', type: 'entrada', quantity: 0, reason: '' });
  const [overrideForm, setOverrideForm] = useState({ productId: '', newValue: 0, reason: '' });

  const handleSave = async () => {
    setSaving(true);
    try { await updateStock(form, user); setModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleOverride = async () => {
    setSaving(true);
    try {
      const result = await adminStockOverride(overrideForm, user);
      alert(`Override aplicado: ${result.productName}\nAnterior: ${result.previousStock} → Nuevo: ${result.newStock}`);
      setOverrideModal(false);
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'productName', label: 'Producto', render: (r) => <span className="font-medium text-gray-800">{r.productName}</span> },
    { key: 'type', label: 'Tipo', render: (r) => {
      const m = MOVEMENT_TYPES[r.type];
      return <span className={`font-medium ${m?.color || ''}`}>{m?.label || r.type}</span>;
    }},
    { key: 'quantity', label: 'Cantidad', render: (r) => formatNumber(r.quantity) },
    { key: 'previousStock', label: 'Anterior', render: (r) => <span className="text-gray-400 text-xs">{formatNumber(r.previousStock)}</span> },
    { key: 'newStock', label: 'Resultante', render: (r) => <span className="font-medium">{formatNumber(r.newStock)}</span> },
    { key: 'reason', label: 'Razón', render: (r) => (
      <span className={`text-xs ${r.reason?.startsWith('[OVERRIDE]') ? 'text-red-600 font-medium' : 'text-gray-500'}`}>{r.reason}</span>
    )},
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Movimientos de Inventario" subtitle={`${movements.length} movimientos`}>
        <button onClick={() => exportMovementsXLSX(movements, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
        {isAdmin && (
          <>
            <button onClick={() => { setOverrideForm({ productId: '', newValue: 0, reason: '' }); setOverrideModal(true); }} className="btn-danger btn-sm"><Shield size={16} /> Override</button>
            <button onClick={() => { setForm({ productId: '', type: 'entrada', quantity: 0, reason: '' }); setModal(true); }} className="btn-primary btn-sm"><Plus size={16} /> Movimiento</button>
          </>
        )}
      </PageHeader>

      {!isAdmin && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex gap-3">
          <AlertTriangle size={20} className="text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">Vista de solo lectura. Para salidas de inventario, use <a href="/menu-orders" className="underline font-medium">Órdenes de Menú</a>.</p>
        </div>
      )}

      <DataTable columns={columns} data={movements} searchField="productName" searchPlaceholder="Buscar producto..."
        filters={[{ key: 'type', label: 'Tipo', options: Object.entries(MOVEMENT_TYPES).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="No hay movimientos registrados" />

      {/* Standard movement */}
      {isAdmin && (
        <Modal open={modal} onClose={() => setModal(false)} title="Registrar movimiento">
          <div className="space-y-4">
            <div><label>Producto</label>
              <select value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))} className="w-full">
                <option value="">Seleccionar...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {formatNumber(p.currentStock)})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label>Tipo</label>
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="w-full">
                  <option value="entrada">Entrada</option><option value="salida">Salida</option><option value="ajuste">Ajuste</option>
                </select>
              </div>
              <div><label>Cantidad</label><input type="number" min="0" step="0.1" value={form.quantity || ''} onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))} className="w-full" /></div>
            </div>
            <div><label>Razón</label><input value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} className="w-full" placeholder="Obligatorio" /></div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.productId || !form.reason} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Registrar'}</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Admin stock override */}
      {isAdmin && (
        <Modal open={overrideModal} onClose={() => setOverrideModal(false)} title="Override de Stock (Admin)">
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex gap-2">
              <Shield size={16} className="text-red-500 shrink-0 mt-0.5" />
              <div className="text-sm text-red-700">
                <p className="font-medium">Acción auditada</p>
                <p>Esto establece el stock a un valor exacto. Se registra en audit_log con valor anterior, nuevo, razón y admin.</p>
              </div>
            </div>
            <div><label>Producto</label>
              <select value={overrideForm.productId} onChange={(e) => setOverrideForm((f) => ({ ...f, productId: e.target.value }))} className="w-full">
                <option value="">Seleccionar...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Actual: {formatNumber(p.currentStock)})</option>)}
              </select>
            </div>
            <div><label>Nuevo valor de stock</label>
              <input type="number" min="0" step="0.1" value={overrideForm.newValue || ''} onChange={(e) => setOverrideForm((f) => ({ ...f, newValue: Number(e.target.value) }))} className="w-full" />
            </div>
            <div><label>Razón (obligatoria)</label>
              <textarea value={overrideForm.reason} onChange={(e) => setOverrideForm((f) => ({ ...f, reason: e.target.value }))} className="w-full" rows="3" placeholder="Describa el motivo del ajuste manual..." />
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setOverrideModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleOverride} disabled={saving || !overrideForm.productId || !overrideForm.reason?.trim()} className="btn-danger btn-sm">{saving ? 'Aplicando...' : 'Aplicar Override'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
