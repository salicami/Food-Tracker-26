import { useState } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { saveMenu } from '../services/menuCourseService';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber } from '../utils/constants';
import { Plus, Eye } from 'lucide-react';

export default function Menus() {
  const { user, role } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: menus } = useFirestoreQuery(
    query(collection(db, 'menus'), orderBy('createdAt', 'desc')),
    ['menus']
  );

  const { data: products } = useFirestoreQuery(
    isAdmin ? query(collection(db, 'products'), where('active', '==', true)) : null,
    ['products-menus', isAdmin]
  );

  const [modal, setModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', date: '', servings: 1, ingredients: [{ productId: '', productName: '', qtyPerServing: 0 }] });

  const updateIngredient = (idx, field, value) => {
    setForm((f) => {
      const ingredients = [...f.ingredients]; ingredients[idx] = { ...ingredients[idx], [field]: value };
      if (field === 'productId') { const prod = (products || []).find((p) => p.id === value); ingredients[idx].productName = prod?.name || ''; }
      return { ...f, ingredients };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, ingredients: form.ingredients.filter((i) => i.productId && i.qtyPerServing > 0).map((i) => ({ ...i, totalQty: i.qtyPerServing * form.servings })) };
      await saveMenu(payload, user); setModal(false);
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const columns = [
    { key: 'name', label: 'Menú', render: (r) => <span className="font-medium text-gray-800">{r.name}</span> },
    { key: 'date', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.date)}</span> },
    { key: 'servings', label: 'Porciones', render: (r) => formatNumber(r.servings) },
    { key: 'ingredients', label: 'Ingredientes', render: (r) => r.ingredients?.length || 0 },
    { key: 'actions', label: '', render: (r) => (
      <button onClick={() => { setSelected(r); setViewModal(true); }} className="text-gray-400 hover:text-brand-600"><Eye size={16} /></button>
    )},
  ];

  return (
    <div>
      <PageHeader title="Menús" subtitle={`${menus.length} menús registrados`}>
        {isAdmin && <button onClick={() => { setForm({ name: '', date: '', servings: 1, ingredients: [{ productId: '', productName: '', qtyPerServing: 0 }] }); setModal(true); }} className="btn-primary btn-sm"><Plus size={16} /> Nuevo menú</button>}
      </PageHeader>

      <DataTable columns={columns} data={menus} searchField="name" searchPlaceholder="Buscar menú..." emptyMessage="Sin menús" />

      {isAdmin && (
        <Modal open={modal} onClose={() => setModal(false)} title="Nuevo menú" wide>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div><label>Nombre</label><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full" /></div>
              <div><label>Fecha</label><input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="w-full" /></div>
              <div><label>Porciones</label><input type="number" min="1" value={form.servings} onChange={(e) => setForm((f) => ({ ...f, servings: Number(e.target.value) }))} className="w-full" /></div>
            </div>
            <div><label>Ingredientes</label>
              {form.ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2 mb-2">
                  <select value={ing.productId} onChange={(e) => updateIngredient(idx, 'productId', e.target.value)} className="flex-1">
                    <option value="">Producto...</option>
                    {(products || []).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatNumber(p.currentStock)} {p.unit})</option>)}
                  </select>
                  <input type="number" min="0" step="0.01" placeholder="Cant/porción" value={ing.qtyPerServing || ''} onChange={(e) => updateIngredient(idx, 'qtyPerServing', Number(e.target.value))} className="w-32" />
                  <span className="self-center text-xs text-gray-400 w-20">Total: {formatNumber((ing.qtyPerServing || 0) * form.servings)}</span>
                  {form.ingredients.length > 1 && <button onClick={() => setForm((f) => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }))} className="text-red-400 px-2">✕</button>}
                </div>
              ))}
              <button onClick={() => setForm((f) => ({ ...f, ingredients: [...f.ingredients, { productId: '', productName: '', qtyPerServing: 0 }] }))} className="text-brand-600 text-sm hover:underline">+ Agregar ingrediente</button>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
              <button onClick={() => setModal(false)} className="btn-secondary btn-sm">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.name} className="btn-primary btn-sm">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </Modal>
      )}

      <Modal open={viewModal} onClose={() => setViewModal(false)} title={`Menú — ${selected?.name}`} wide>
        {selected && (
          <div>
            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              <div><span className="text-gray-500">Fecha:</span> {formatDate(selected.date)}</div>
              <div><span className="text-gray-500">Porciones:</span> {formatNumber(selected.servings)}</div>
            </div>
            <table className="table-base"><thead><tr><th>Ingrediente</th><th>Cant/porción</th><th>Total</th></tr></thead>
              <tbody>{selected.ingredients?.map((ing, i) => <tr key={i}><td>{ing.productName}</td><td>{formatNumber(ing.qtyPerServing)}</td><td>{formatNumber(ing.totalQty)}</td></tr>)}</tbody>
            </table>
            {selected.recipe?.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium text-gray-700 mb-2">Preparación</h4>
                <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
                  {selected.recipe.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
