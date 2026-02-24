import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import { getUserData, deleteUserData } from '../services/userService';
import PageHeader from '../components/PageHeader';
import { formatDate, ROLES } from '../utils/constants';
import { Save, Trash2, Download } from 'lucide-react';

export default function Profile() {
  const { user, profile, role } = useAuthStore();
  const [form, setForm] = useState({ displayName: profile?.displayName || '', phone: profile?.phone || '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { displayName: form.displayName, phone: form.phone });
      setMsg('Datos actualizados correctamente.');
    } catch (e) { setMsg('Error: ' + e.message); }
    finally { setSaving(false); }
  };

  const handleExport = async () => {
    try {
      const data = await getUserData(user.uid);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'mis-datos-food-tracker.json'; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert(e.message); }
  };

  const handleDelete = async () => {
    if (!confirm('¿Está seguro? Esta acción eliminará sus datos personales permanentemente.')) return;
    if (!confirm('Confirme nuevamente: sus datos serán anonimizados y su cuenta desactivada.')) return;
    try {
      await deleteUserData(user.uid);
      alert('Datos eliminados. Su cuenta ha sido desactivada.');
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Mi perfil" subtitle="Gestione sus datos personales" />
      <div className="card mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Información personal</h3>
        <div className="space-y-4">
          <div><label>Correo electrónico</label><input value={profile?.email || ''} disabled className="w-full bg-cream-100" /></div>
          <div><label>Nombre completo</label><input value={form.displayName} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} className="w-full" /></div>
          <div><label>Teléfono (opcional)</label><input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="w-full" placeholder="+57..." /></div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-gray-500">Rol:</span> <span className={ROLES[role]?.color}>{ROLES[role]?.label}</span></div>
            <div><span className="text-gray-500">Registro:</span> {formatDate(profile?.createdAt)}</div>
          </div>
          {msg && <p className="text-sm text-brand-600 bg-brand-50 rounded-lg p-2">{msg}</p>}
          <button onClick={handleSave} disabled={saving} className="btn-primary btn-sm"><Save size={16} /> {saving ? 'Guardando...' : 'Guardar cambios'}</button>
        </div>
      </div>
      <div className="card">
        <h3 className="font-semibold text-gray-800 mb-2">Derechos sobre sus datos</h3>
        <p className="text-sm text-gray-500 mb-4">En cumplimiento de la Ley 1581 de 2012, usted puede ejercer sus derechos de acceso, rectificación y supresión.</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleExport} className="btn-secondary btn-sm"><Download size={16} /> Descargar mis datos</button>
          <button onClick={handleDelete} className="btn-danger btn-sm"><Trash2 size={16} /> Solicitar eliminación</button>
        </div>
      </div>
    </div>
  );
}
