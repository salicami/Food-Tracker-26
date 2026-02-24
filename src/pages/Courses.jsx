import { useState, useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { saveCourse } from '../services/menuCourseService';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber } from '../utils/constants';
import { Plus, Eye } from 'lucide-react';

export default function Courses() {
  const { user, role } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: allCourses } = useFirestoreQuery(
    query(collection(db, 'courses'), orderBy('name')),
    ['courses']
  );

  // Instructor only sees their courses
  const courses = useMemo(() => {
    if (isAdmin) return allCourses;
    return allCourses.filter((c) => c.instructor === user?.uid);
  }, [allCourses, isAdmin, user]);

  const { data: instructors } = useFirestoreQuery(
    isAdmin ? query(collection(db, 'users'), orderBy('displayName')) : null,
    ['instructors', isAdmin]
  );

  const [modal, setModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', instructor: '', startDate: '', endDate: '' });

  const handleSave = async () => {
    setSaving(true);
    try { await saveCourse(form, user); setModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'name', label: 'Curso', render: (r) => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'startDate', label: 'Inicio', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.startDate)}</span> },
    { key: 'endDate', label: 'Fin', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.endDate)}</span> },
    { key: 'allocated', label: 'Productos', render: (r) => r.allocatedProducts?.length || 0 },
    { key: 'active', label: 'Estado', render: (r) => <span className={r.active ? 'badge-green' : 'badge-gray'}>{r.active ? 'Activo' : 'Inactivo'}</span> },
    { key: 'actions', label: '', render: (r) => (
      <button onClick={() => { setSelected(r); setViewModal(true); }} className="text-gray-400 hover:text-brand-600"><Eye size={16} /></button>
    )},
  ];

  return (
    <div>
      <PageHeader title="Cursos" subtitle={isAdmin ? `${courses.length} cursos` : `Mis cursos (${courses.length})`}>
        {isAdmin && <button onClick={() => { setForm({ name: '', instructor: '', startDate: '', endDate: '' }); setModal(true); }} className="btn-primary btn-sm"><Plus size={16} /> Nuevo curso</button>}
      </PageHeader>

      {!isAdmin && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 text-sm text-blue-800">
          Solo se muestran los cursos asignados a usted.
        </div>
      )}

      <DataTable columns={columns} data={courses} searchField="name" searchPlaceholder="Buscar curso..." emptyMessage="No hay cursos" />

      {isAdmin && (
        <Modal open={modal} onClose={() => setModal(false)} title="Nuevo curso">
          <div className="space-y-4">
            <div><label>Nombre</label><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full" /></div>
            <div><label>Instructor</label>
              <select value={form.instructor} onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))} className="w-full">
                <option value="">Seleccionar...</option>
                {(instructors || []).filter((i) => i.role === 'instructor').map((i) => <option key={i.id} value={i.id}>{i.displayName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label>Inicio</label><input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="w-full" /></div>
              <div><label>Fin</label><input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="w-full" /></div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.name} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      <Modal open={viewModal} onClose={() => setViewModal(false)} title={`Curso — ${selected?.name}`} wide>
        {selected && (
          <div>
            <div className="text-sm mb-4"><span className="text-gray-500">Periodo:</span> {formatDate(selected.startDate)} — {formatDate(selected.endDate)}</div>
            {selected.allocatedProducts?.length > 0 ? (
              <table className="table-base"><thead><tr><th>Producto</th><th>Asignado</th><th>Usado</th></tr></thead>
                <tbody>{selected.allocatedProducts.map((p, i) => <tr key={i}><td>{p.productName}</td><td>{formatNumber(p.allocatedQty)}</td><td>{formatNumber(p.usedQty || 0)}</td></tr>)}</tbody>
              </table>
            ) : <p className="text-sm text-gray-400">Sin productos asignados.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
