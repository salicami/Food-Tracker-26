import { useState } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import {
  createReceptionValidation, instructorReviewValidation,
  adminApproveValidation, adminRejectValidation,
} from '../services/receptionService';
import { exportValidationsXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber, VALIDATION_STATUS } from '../utils/constants';
import { ClipboardCheck, Check, X as XIcon, Eye, Download } from 'lucide-react';

export default function ReceptionValidations() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';
  const isInstructor = role === 'instructor';
  const isAprendiz = role === 'aprendiz';

  const { data: validations } = useFirestoreQuery(
    query(collection(db, 'reception_validations'), orderBy('createdAt', 'desc')),
    ['validations']
  );

  // Aprendiz: only orders in 'active_for_validation' state are visible (enforced by rules too)
  const { data: orders } = useFirestoreQuery(
    isAprendiz ? query(collection(db, 'purchase_orders'), where('status', '==', 'active_for_validation')) : null,
    ['orders-for-validation', isAprendiz]
  );

  const [createModal, setCreateModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [validationItems, setValidationItems] = useState([]);
  const [validationNotes, setValidationNotes] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  // Check if aprendiz already submitted a validation for this order
  const alreadyValidated = (orderId) => validations.some((v) => v.orderId === orderId && v.validatedBy === user?.uid);

  const openCreateForOrder = (order) => {
    if (alreadyValidated(order.id)) { alert('Ya envió una validación para esta orden. No se puede editar.'); return; }
    setSelectedOrder(order);
    setValidationItems(order.items.map((i) => ({
      productId: i.productId, productName: i.productName,
      orderedQty: i.quantity, receivedQty: i.quantity, notes: '',
    })));
    setValidationNotes('');
    setCreateModal(true);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await createReceptionValidation(
        { orderId: selectedOrder.id, items: validationItems, notes: validationNotes },
        user,
        { courseName: profile?.courseName || 'Sin curso', courseId: profile?.courseId || null }
      );
      setCreateModal(false);
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleInstructorReview = async (valId, approved) => {
    setSaving(true);
    try { await instructorReviewValidation(valId, { approved, notes: reviewNotes }, user); setViewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleAdminApprove = async (valId) => {
    setSaving(true);
    try { await adminApproveValidation(valId, user); setViewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleAdminReject = async (valId) => {
    setSaving(true);
    try { await adminRejectValidation(valId, reviewNotes, user); setViewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const openView = (val) => { setSelected(val); setReviewNotes(''); setViewModal(true); };

  const columns = [
    { key: 'orderId', label: 'Orden', render: (r) => <span className="font-mono text-xs">{r.orderId?.slice(0, 8)}</span> },
    { key: 'validatedByName', label: 'Validado por', render: (r) => (
      <div><span className="font-medium text-gray-800 text-xs">{r.validatedByName}</span><br /><span className="text-xs text-gray-400">{r.courseName}</span></div>
    )},
    { key: 'items', label: 'Items', render: (r) => r.items?.length || 0 },
    { key: 'status', label: 'Estado', render: (r) => <span className={VALIDATION_STATUS[r.status]?.color}>{VALIDATION_STATUS[r.status]?.label}</span> },
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    { key: 'actions', label: '', render: (r) => (
      <button onClick={() => openView(r)} className="text-gray-400 hover:text-brand-600"><Eye size={16} /></button>
    )},
  ];

  return (
    <div>
      <PageHeader title="Validaciones de Recepción" subtitle="Cadena: Aprendiz → Instructor → Admin">
        {(isAdmin || isInstructor) && <button onClick={() => exportValidationsXLSX(validations, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>}
      </PageHeader>

      {/* Aprendiz: orders ready for validation */}
      {isAprendiz && (
        <div className="card mb-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <ClipboardCheck size={16} className="text-brand-500" />
            Órdenes listas para validación
          </h3>
          {(orders || []).length === 0 ? <p className="text-sm text-gray-400">No hay órdenes en estado de validación.</p> : (
            <div className="space-y-3">
              {orders.map((order) => {
                const done = alreadyValidated(order.id);
                return (
                  <div key={order.id} className="flex items-center justify-between py-3 border-b border-cream-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">Orden #{order.id.slice(0, 8)} — {order.supplierName}</p>
                      <p className="text-xs text-gray-500">{order.items?.length} productos · {formatDate(order.createdAt)}</p>
                    </div>
                    {done ? (
                      <span className="badge-green text-xs">Ya validada (solo lectura)</span>
                    ) : (
                      <button onClick={() => openCreateForOrder(order)} className="btn-primary btn-sm">
                        <ClipboardCheck size={14} /> Validar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <DataTable columns={columns} data={validations} searchField="validatedByName"
        searchPlaceholder="Buscar por validador..."
        filters={[{ key: 'status', label: 'Estado', options: Object.entries(VALIDATION_STATUS).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="Sin validaciones" />

      {/* Create validation (aprendiz) */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Validar recepción de inventario" wide>
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-800">
            Ingrese cantidades recibidas. Solo puede reportar cantidades <strong>iguales o menores</strong> a lo ordenado.
            Una vez enviada, esta validación <strong>no se puede editar</strong>.
          </div>
          {validationItems.map((item, idx) => (
            <div key={idx} className="flex items-center gap-4 py-2 border-b border-cream-100">
              <span className="flex-1 text-sm font-medium">{item.productName}</span>
              <span className="text-xs text-gray-400">Ordenado: {formatNumber(item.orderedQty)}</span>
              <input type="number" min="0" max={item.orderedQty} value={item.receivedQty}
                onChange={(e) => {
                  const val = Math.min(Math.max(0, Number(e.target.value)), item.orderedQty);
                  const c = [...validationItems]; c[idx] = { ...c[idx], receivedQty: val };
                  setValidationItems(c);
                }} className="w-24" />
              <input placeholder="Novedad..." value={item.notes}
                onChange={(e) => { const c = [...validationItems]; c[idx] = { ...c[idx], notes: e.target.value }; setValidationItems(c); }}
                className="w-40 text-xs" />
            </div>
          ))}
          <div><label>Notas generales</label><textarea value={validationNotes} onChange={(e) => setValidationNotes(e.target.value)} className="w-full" rows="2" /></div>
          <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
            <button onClick={() => setCreateModal(false)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleCreate} disabled={saving} className="btn-primary btn-sm">{saving ? 'Enviando...' : 'Enviar validación (definitivo)'}</button>
          </div>
        </div>
      </Modal>

      {/* View/Review */}
      <Modal open={viewModal} onClose={() => setViewModal(false)} title="Detalle de validación" wide>
        {selected && (
          <div className="space-y-4">
            <div className="bg-cream-100 rounded-xl p-4 text-sm grid grid-cols-2 gap-2">
              <p><strong>Orden:</strong> #{selected.orderId?.slice(0, 8)}</p>
              <p><strong>Validador:</strong> {selected.validatedByName}</p>
              <p><strong>Curso:</strong> {selected.courseName}</p>
              <p><strong>Fecha:</strong> {formatDate(selected.validatedAt || selected.createdAt)}</p>
              <p><strong>Estado:</strong> <span className={VALIDATION_STATUS[selected.status]?.color}>{VALIDATION_STATUS[selected.status]?.label}</span></p>
              {selected.isEditable === false && <p className="text-xs text-gray-400 col-span-2">Solo lectura — ya fue enviada.</p>}
            </div>

            <table className="table-base">
              <thead><tr><th>Producto</th><th>Ordenado</th><th>Recibido</th><th>Diferencia</th><th>Novedad</th></tr></thead>
              <tbody>
                {selected.items?.map((item, i) => (
                  <tr key={i} className={item.difference > 0 ? 'bg-red-50' : ''}>
                    <td>{item.productName}</td><td>{formatNumber(item.orderedQty)}</td>
                    <td className="font-medium">{formatNumber(item.receivedQty)}</td>
                    <td className={item.difference > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>{item.difference > 0 ? `-${formatNumber(item.difference)}` : 'OK'}</td>
                    <td className="text-xs text-gray-500">{item.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selected.notes && <p className="text-sm text-gray-600 bg-cream-50 rounded-lg p-3">{selected.notes}</p>}

            {/* Instructor review */}
            {isInstructor && selected.status === 'pendiente_instructor' && (
              <div className="border-t border-cream-200 pt-4">
                <label>Notas del instructor</label>
                <input value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className="w-full mb-3" />
                <div className="flex justify-end gap-3">
                  <button onClick={() => handleInstructorReview(selected.id, false)} disabled={saving} className="btn-danger btn-sm"><XIcon size={14} /> Rechazar</button>
                  <button onClick={() => handleInstructorReview(selected.id, true)} disabled={saving} className="btn-primary btn-sm"><Check size={14} /> Aprobar → Admin</button>
                </div>
              </div>
            )}

            {/* Admin approval */}
            {isAdmin && selected.status === 'pendiente_admin' && (
              <div className="border-t border-cream-200 pt-4">
                <label>Notas del admin</label>
                <input value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className="w-full mb-3" />
                <div className="flex justify-end gap-3">
                  <button onClick={() => handleAdminReject(selected.id)} disabled={saving} className="btn-danger btn-sm"><XIcon size={14} /> Rechazar</button>
                  <button onClick={() => handleAdminApprove(selected.id)} disabled={saving} className="btn-primary btn-sm"><Check size={14} /> Aprobar y ejecutar entrada</button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
