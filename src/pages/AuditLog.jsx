import { collection, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { exportAuditXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import { formatDate } from '../utils/constants';
import { Download } from 'lucide-react';

export default function AuditLog() {
  const { profile } = useAuthStore();
  const { data: logs } = useFirestoreQuery(
    query(collection(db, 'audit_log'), orderBy('timestamp', 'desc'), limit(500)),
    ['audit-log']
  );

  const columns = [
    { key: 'action', label: 'Acción', render: (r) => (
      <span className="font-medium text-gray-800 text-xs">{r.action}</span>
    )},
    { key: 'collection', label: 'Colección', render: (r) => (
      <span className="text-gray-500 text-xs">{r.collection}</span>
    )},
    { key: 'documentId', label: 'Documento', render: (r) => (
      <span className="text-gray-400 text-xs font-mono">{r.documentId?.slice(0, 12)}...</span>
    )},
    { key: 'userName', label: 'Usuario', render: (r) => (
      <span className="text-gray-600 text-xs">{r.userName}</span>
    )},
    { key: 'reason', label: 'Razón', render: (r) => (
      <span className="text-gray-500 text-xs">{r.reason || '—'}</span>
    )},
    { key: 'changes', label: 'Cambios', render: (r) => (
      <details className="text-xs">
        <summary className="cursor-pointer text-brand-600">Ver</summary>
        <div className="mt-1 p-2 bg-cream-50 rounded text-xs font-mono max-w-xs overflow-auto">
          {r.before && <div className="text-red-500">- {JSON.stringify(r.before, null, 1)}</div>}
          {r.after && <div className="text-green-600">+ {JSON.stringify(r.after, null, 1)}</div>}
        </div>
      </details>
    )},
    { key: 'timestamp', label: 'Fecha', render: (r) => (
      <span className="text-gray-500 text-xs">{formatDate(r.timestamp)}</span>
    )},
  ];

  const actionOptions = [...new Set(logs.map((l) => l.action))].map((a) => ({ value: a, label: a }));

  return (
    <div>
      <PageHeader title="Auditoría" subtitle={`${logs.length} registros`}>
        <button onClick={() => exportAuditXLSX(logs, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
      </PageHeader>
      <DataTable
        columns={columns}
        data={logs}
        searchField="userName"
        searchPlaceholder="Buscar por usuario..."
        filters={actionOptions.length > 0 ? [{ key: 'action', label: 'Acción', options: actionOptions }] : undefined}
        emptyMessage="Sin registros de auditoría"
      />
    </div>
  );
}
