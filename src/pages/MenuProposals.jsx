import { useState } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { approveMenuProposal, rejectMenuProposal } from '../services/menuProposalService';
import { exportProposalsXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber, PROPOSAL_STATUS } from '../utils/constants';
import { Eye, Check, X as XIcon, Lightbulb, Download } from 'lucide-react';

export default function MenuProposals() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: proposals } = useFirestoreQuery(
    query(collection(db, 'menu_proposals'), orderBy('createdAt', 'desc')),
    ['menu-proposals']
  );

  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const handleApprove = async (id) => {
    setSaving(true);
    try {
      const menuId = await approveMenuProposal(id, selected, user);
      alert(`Propuesta aprobada. Menú creado: ${menuId?.slice(0, 8)}`);
      setViewModal(false);
    }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleReject = async (id) => {
    setSaving(true);
    try { await rejectMenuProposal(id, rejectReason, user); setViewModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'name', label: 'Menú propuesto', render: (r) => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'proposedByName', label: 'Propuesto por', render: (r) => <span className="text-gray-500 text-xs">{r.proposedByName}</span> },
    { key: 'servings', label: 'Porciones', render: (r) => formatNumber(r.servings) },
    { key: 'ingredients', label: 'Ingredientes', render: (r) => r.ingredients?.length || 0 },
    { key: 'status', label: 'Estado', render: (r) => <span className={PROPOSAL_STATUS[r.status]?.color}>{PROPOSAL_STATUS[r.status]?.label}</span> },
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    { key: 'actions', label: '', render: (r) => (
      <button onClick={() => { setSelected(r); setRejectReason(''); setViewModal(true); }} className="text-gray-400 hover:text-brand-600"><Eye size={16} /></button>
    )},
  ];

  return (
    <div>
      <PageHeader title="Propuestas de Menú" subtitle="Sugerencias de instructores para validación">
        <button onClick={() => exportProposalsXLSX(proposals, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Lightbulb size={16} /> {proposals.filter((p) => p.status === 'pendiente').length} pendientes
        </div>
      </PageHeader>

      <DataTable columns={columns} data={proposals} searchField="name" searchPlaceholder="Buscar propuesta..."
        filters={[{ key: 'status', label: 'Estado', options: Object.entries(PROPOSAL_STATUS).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="Sin propuestas de menú" />

      <Modal open={viewModal} onClose={() => setViewModal(false)} title="Detalle de propuesta" wide>
        {selected && (
          <div className="space-y-4">
            <div className="bg-cream-100 rounded-xl p-4 text-sm grid grid-cols-2 gap-2">
              <p><strong>Nombre:</strong> {selected.name}</p>
              <p><strong>Porciones:</strong> {selected.servings}</p>
              <p><strong>Propuesto por:</strong> {selected.proposedByName}</p>
              <p><strong>Estado:</strong> <span className={PROPOSAL_STATUS[selected.status]?.color}>{PROPOSAL_STATUS[selected.status]?.label}</span></p>
            </div>

            {selected.ingredients?.length > 0 && (
              <table className="table-base">
                <thead><tr><th>Ingrediente</th><th>Cant/Porción</th><th>Total</th></tr></thead>
                <tbody>{selected.ingredients.map((ing, i) => (
                  <tr key={i}><td>{ing.productName}</td><td>{formatNumber(ing.qtyPerServing)}</td><td className="font-medium">{formatNumber(ing.totalQty)}</td></tr>
                ))}</tbody>
              </table>
            )}

            {selected.notes && <p className="text-sm text-gray-600 bg-cream-50 rounded-lg p-3">{selected.notes}</p>}

            {selected.reviewNotes && (
              <p className="text-sm text-gray-600 bg-yellow-50 rounded-lg p-3">
                <strong>Revisión:</strong> {selected.reviewNotes}
              </p>
            )}

            {isAdmin && selected.status === 'pendiente' && (
              <div className="border-t border-cream-200 pt-4 space-y-3">
                <div><label>Razón de rechazo (si aplica)</label>
                  <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full" placeholder="Opcional para aprobación, requerido para rechazo" />
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => handleReject(selected.id)} disabled={saving || !rejectReason} className="btn-danger btn-sm"><XIcon size={14} /> Rechazar</button>
                  <button onClick={() => handleApprove(selected.id)} disabled={saving} className="btn-primary btn-sm"><Check size={14} /> Aprobar</button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
