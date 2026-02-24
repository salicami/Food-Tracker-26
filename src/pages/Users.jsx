import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { createUser, setUserRole } from '../services/userService';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, ROLES } from '../utils/constants';
import { UserCog, UserPlus } from 'lucide-react';

export default function Users() {
  const { data: users } = useFirestoreQuery(query(collection(db, 'users'), orderBy('createdAt', 'desc')), ['all-users']);

  const [modal, setModal] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [newRole, setNewRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', displayName: '', role: 'aprendiz' });

  const openRoleChange = (u) => { setSelected(u); setNewRole(u.role); setModal(true); };

  const handleRoleChange = async () => {
    setSaving(true);
    try { await setUserRole(selected.id, newRole); setModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleCreateUser = async () => {
    setSaving(true);
    try { await createUser(newUser); setCreateModal(false); setNewUser({ email: '', displayName: '', role: 'aprendiz' }); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'displayName', label: 'Nombre', render: (r) => (
      <div><span className="font-medium text-gray-800">{r.displayName || '—'}</span>{!r.active && <span className="ml-2 badge-red">Inactivo</span>}</div>
    )},
    { key: 'email', label: 'Correo', render: (r) => <span className="text-gray-500">{r.email}</span> },
    { key: 'role', label: 'Rol', render: (r) => <span className={ROLES[r.role]?.color || 'badge-gray'}>{ROLES[r.role]?.label || r.role}</span> },
    { key: 'dataConsent', label: 'Consentimiento', render: (r) => r.dataConsent ? <span className="badge-green">Sí</span> : <span className="badge-red">No</span> },
    { key: 'createdAt', label: 'Registro', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    { key: 'actions', label: '', render: (r) => <button onClick={() => openRoleChange(r)} className="text-gray-400 hover:text-brand-600"><UserCog size={16} /></button> },
  ];

  const roleFilter = Object.entries(ROLES).map(([k, v]) => ({ value: k, label: v.label }));

  return (
    <div>
      <PageHeader title="Usuarios" subtitle={`${users.length} usuarios registrados`}>
        <button onClick={() => setCreateModal(true)} className="btn-primary btn-sm"><UserPlus size={16} /> Nuevo usuario</button>
      </PageHeader>
      <DataTable columns={columns} data={users} searchField="displayName" searchPlaceholder="Buscar usuario..."
        filters={[{ key: 'role', label: 'Rol', options: roleFilter }]} emptyMessage="No hay usuarios" />

      {/* Role change */}
      <Modal open={modal} onClose={() => setModal(false)} title="Cambiar rol de usuario">
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Usuario: <strong>{selected.displayName}</strong> ({selected.email})</p>
            <div><label>Nuevo rol</label><select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="w-full">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleRoleChange} disabled={saving} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Cambiar rol'}</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create user */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Nuevo usuario">
        <div className="space-y-4">
          <div><label>Correo electrónico</label><input type="email" value={newUser.email} onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))} placeholder="usuario@sena.edu.co" className="w-full" /></div>
          <div><label>Nombre completo</label><input value={newUser.displayName} onChange={(e) => setNewUser((u) => ({ ...u, displayName: e.target.value }))} className="w-full" /></div>
          <div><label>Rol</label><select value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))} className="w-full">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
          <p className="text-xs text-gray-400 bg-cream-100 rounded-lg p-3">Se creará con contraseña temporal <strong>TempPass123!</strong>. El usuario deberá cambiarla en su primer acceso.</p>
          <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
            <button onClick={() => setCreateModal(false)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleCreateUser} disabled={saving || !newUser.email} className="btn-primary btn-sm">{saving ? 'Creando...' : 'Crear usuario'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
