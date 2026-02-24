import { useState } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { saveProduct } from '../services/productService';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import StockBadge from '../components/StockBadge';
import Modal from '../components/Modal';
import { formatNumber, formatCurrency, CATEGORIES, UNITS } from '../utils/constants';
import { exportProductsXLSX } from '../utils/exportExcel';
import { Plus, Pencil, Download, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';

const EMPTY = { name: '', category: 'otro', unit: 'kg', currentStock: 0, minStock: 5, cost: 0, active: true };

export default function Products() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), orderBy('name')),
    ['products']
  );

  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const openCreate = () => { setForm(EMPTY); setEditId(null); setModal(true); };
  const openEdit = (p) => {
    setForm({ name: p.name, category: p.category, unit: p.unit, currentStock: p.currentStock, minStock: p.minStock, cost: p.cost || 0, active: p.active });
    setEditId(p.id); setModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try { await saveProduct({ ...form, id: editId }, user); setModal(false); }
    catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const u = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const columns = [
    { key: 'name', label: 'Producto', render: (r) => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'category', label: 'Categoría', render: (r) => <span className="capitalize text-gray-600">{r.category}</span> },
    { key: 'currentStock', label: 'Stock', render: (r) => <span>{formatNumber(r.currentStock)} {r.unit}</span> },
    { key: 'reserved', label: 'Reservado', render: (r) => r.reservedStock ? <span className="text-blue-600 text-xs">{formatNumber(r.reservedStock)}</span> : <span className="text-gray-300">—</span> },
    { key: 'minStock', label: 'Mín.', render: (r) => <span className="text-gray-500">{formatNumber(r.minStock)}</span> },
    { key: 'status', label: 'Estado', render: (r) => <StockBadge current={r.currentStock} min={r.minStock} /> },
    { key: 'cost', label: 'Costo unit.', render: (r) => formatCurrency(r.cost) },
    ...(isAdmin ? [{ key: 'actions', label: '', render: (r) => (
      <button onClick={() => openEdit(r)} className="text-gray-400 hover:text-brand-600"><Pencil size={16} /></button>
    )}] : []),
  ];

  return (
    <div>
      <PageHeader title="Productos" subtitle={`${products.length} productos registrados`}>
        <button onClick={() => exportProductsXLSX(products, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
        {isAdmin && <button onClick={openCreate} className="btn-primary btn-sm"><Plus size={16} /> Nuevo producto</button>}
        {!isAdmin && (
          <Link to="/requests" className="btn-primary btn-sm"><ClipboardList size={16} /> Solicitar producto</Link>
        )}
      </PageHeader>

      <DataTable columns={columns} data={products} searchField="name" searchPlaceholder="Buscar producto..."
        filters={[{ key: 'category', label: 'Categoría', options: CATEGORIES.map((c) => ({ value: c, label: c })) }]}
        emptyMessage="No hay productos registrados" />

      {isAdmin && (
        <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar producto' : 'Nuevo producto'}>
          <div className="space-y-4">
            <div><label>Nombre</label><input value={form.name} onChange={(e) => u('name', e.target.value)} className="w-full" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label>Categoría</label><select value={form.category} onChange={(e) => u('category', e.target.value)} className="w-full">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label>Unidad</label><select value={form.unit} onChange={(e) => u('unit', e.target.value)} className="w-full">{UNITS.map((x) => <option key={x}>{x}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label>Stock mínimo</label><input type="number" min="0" value={form.minStock} onChange={(e) => u('minStock', Number(e.target.value))} className="w-full" /></div>
              <div><label>Costo unitario (COP)</label><input type="number" min="0" value={form.cost} onChange={(e) => u('cost', Number(e.target.value))} className="w-full" /></div>
            </div>
            {editId && <div className="flex items-center gap-2"><input type="checkbox" id="active" checked={form.active} onChange={(e) => u('active', e.target.checked)} /><label htmlFor="active" className="mb-0">Activo</label></div>}
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.name} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
