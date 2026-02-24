import { useState } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import {
  createProductRequest,
  approveProductRequest,
  rejectProductRequest,
} from '../services/productRequestService';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, REQUEST_STATUS, CATEGORIES, UNITS } from '../utils/constants';
import { Plus, Check, X as XIcon, Pencil } from 'lucide-react';

export default function ProductRequests() {
  const { user, role } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: requests } = useFirestoreQuery(
    query(collection(db, 'product_requests'), orderBy('createdAt', 'desc')),
    ['product-requests']
  );

  const [createModal, setCreateModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'otro', unit: 'kg', minStock: 5, cost: 0, notes: '' });
  const [modifications, setModifications] = useState({});
  const [rejectReason, setRejectReason] = useState('');

  const handleCreate = async () => {
    setSaving(true);
    try { await createProductRequest(form, user); setCreateModal(false); setForm({ name: '', category: 'otro', unit: 'kg', minStock: 5, cost: 0, notes: '' }); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const openReview = (req) => {
    setSelected(req);
    setModifications({ name: req.name, category: req.category, unit: req.unit, minStock: req.minStock, cost: req.cost });
    setRejectReason('');
    setReviewModal(true);
  };

  const handleApprove = async () => {
    setSaving(true);
    try { await approveProductRequest(selected.id, modifications, user); setReviewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleReject = async () => {
    setSaving(true);
    try { await rejectProductRequest(selected.id, rejectReason, user); setReviewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'name', label: 'Producto', render: (r) => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'category', label: 'Categoría', render: (r) => <span className="capitalize text-gray-600">{r.category}</span> },
    { key: 'requestedByName', label: 'Solicitante', render: (r) => <span className="text-gray-500 text-xs">{r.requestedByName}</span> },
    { key: 'status', label: 'Estado', render: (r) => <span className={REQUEST_STATUS[r.status]?.color}>{REQUEST_STATUS[r.status]?.label}</span> },
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    ...(isAdmin ? [{ key: 'actions', label: '', render: (r) => r.status === 'pendiente' ? (
      <button onClick={() => openReview(r)} className="text-gray-400 hover:text-brand-600"><Pencil size={16} /></button>
    ) : null }] : []),
  ];

  return (
    <div>
      <PageHeader title="Solicitudes de Productos" subtitle="Flujo de aprobación para nuevos productos">
        {!isAdmin && (
          <button onClick={() => setCreateModal(true)} className="btn-primary btn-sm">
            <Plus size={16} /> Solicitar producto
          </button>
        )}
      </PageHeader>

      <DataTable
        columns={columns}
        data={requests}
        searchField="name"
        searchPlaceholder="Buscar solicitud..."
        filters={[{ key: 'status', label: 'Estado', options: Object.entries(REQUEST_STATUS).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="Sin solicitudes"
      />

      {/* Create request (instructor) */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Solicitar nuevo producto">
        <div className="space-y-4">
          <div><label>Nombre del producto</label><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label>Categoría</label><select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="w-full">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label>Unidad</label><select value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} className="w-full">{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label>Stock mínimo sugerido</label><input type="number" min="0" value={form.minStock} onChange={(e) => setForm((f) => ({ ...f, minStock: Number(e.target.value) }))} className="w-full" /></div>
            <div><label>Costo estimado (COP)</label><input type="number" min="0" value={form.cost} onChange={(e) => setForm((f) => ({ ...f, cost: Number(e.target.value) }))} className="w-full" /></div>
          </div>
          <div><label>Notas adicionales</label><textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="w-full" rows="2" /></div>
          <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
            <button onClick={() => setCreateModal(false)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleCreate} disabled={saving || !form.name} className="btn-primary btn-sm">{saving ? 'Enviando...' : 'Enviar solicitud'}</button>
          </div>
        </div>
      </Modal>

      {/* Admin review modal */}
      <Modal open={reviewModal} onClose={() => setReviewModal(false)} title="Revisar solicitud" wide>
        {selected && (
          <div className="space-y-4">
            <div className="bg-cream-100 rounded-xl p-4 text-sm">
              <p><strong>Solicitante:</strong> {selected.requestedByName}</p>
              <p><strong>Fecha:</strong> {formatDate(selected.createdAt)}</p>
              {selected.notes && <p><strong>Notas:</strong> {selected.notes}</p>}
            </div>

            <p className="text-sm text-gray-600 font-medium">Puede aprobar tal cual o modificar antes de aprobar:</p>
            <div className="grid grid-cols-2 gap-4">
              <div><label>Nombre</label><input value={modifications.name || ''} onChange={(e) => setModifications((m) => ({ ...m, name: e.target.value }))} className="w-full" /></div>
              <div><label>Categoría</label><select value={modifications.category || 'otro'} onChange={(e) => setModifications((m) => ({ ...m, category: e.target.value }))} className="w-full">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label>Unidad</label><select value={modifications.unit || 'kg'} onChange={(e) => setModifications((m) => ({ ...m, unit: e.target.value }))} className="w-full">{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label>Stock mínimo</label><input type="number" min="0" value={modifications.minStock ?? 0} onChange={(e) => setModifications((m) => ({ ...m, minStock: Number(e.target.value) }))} className="w-full" /></div>
              <div><label>Costo (COP)</label><input type="number" min="0" value={modifications.cost ?? 0} onChange={(e) => setModifications((m) => ({ ...m, cost: Number(e.target.value) }))} className="w-full" /></div>
            </div>

            <div><label>Razón de rechazo (solo si rechaza)</label><input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Razón..." className="w-full" /></div>

            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={handleReject} disabled={saving} className="btn-danger btn-sm"><XIcon size={14} /> Rechazar</button>
              <button onClick={handleApprove} disabled={saving} className="btn-primary btn-sm"><Check size={14} /> {saving ? 'Procesando...' : 'Aprobar'}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
