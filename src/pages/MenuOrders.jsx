import { useState } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import useAuthStore from '../stores/authStore';
import useFirestoreQuery from '../hooks/useFirestoreQuery';
import { createMenuOrder, approveMenuOrder, cancelMenuOrder } from '../services/menuOrderService';
import { createMenuProposal } from '../services/menuProposalService';
import { exportMenuOrdersXLSX } from '../utils/exportExcel';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatDate, formatNumber, MENU_ORDER_STATUS } from '../utils/constants';
import { Plus, Check, XCircle, Clock, UtensilsCrossed, BookOpen, Lightbulb, Download } from 'lucide-react';

export default function MenuOrders() {
  const { user, role, profile } = useAuthStore();
  const isAdmin = role === 'admin';
  const isInstructor = role === 'instructor';

  const { data: orders } = useFirestoreQuery(
    query(collection(db, 'menu_orders'), orderBy('createdAt', 'desc')),
    ['menu-orders']
  );
  const { data: products } = useFirestoreQuery(
    query(collection(db, 'products'), where('active', '==', true)),
    ['products-menu-orders']
  );
  const { data: courses } = useFirestoreQuery(
    query(collection(db, 'courses'), where('active', '==', true)),
    ['courses-menu-orders']
  );
  const { data: menus } = useFirestoreQuery(
    query(collection(db, 'menus'), orderBy('name')),
    ['menus-for-orders']
  );

  const [mode, setMode] = useState(null); // 'menu' | 'course' | 'proposal'
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ menuName: '', courseId: '', items: [] });
  const [proposalForm, setProposalForm] = useState({ name: '', servings: 1, ingredients: [{ productId: '', productName: '', qtyPerServing: 0 }], notes: '' });

  // BY MENU: select a menu → auto-explode ingredients
  const handleSelectMenu = (menuId) => {
    const menu = menus.find((m) => m.id === menuId);
    if (!menu) return;
    setForm({
      menuName: `Menú: ${menu.name}`,
      courseId: '',
      items: menu.ingredients.map((ing) => ({
        productId: ing.productId, productName: ing.productName,
        quantity: ing.totalQty, unit: 'kg',
      })),
    });
  };

  // BY COURSE: manual selection
  const addManualItem = () => setForm((f) => ({ ...f, items: [...f.items, { productId: '', productName: '', quantity: 0, unit: 'kg' }] }));
  const updateManualItem = (idx, field, value) => {
    setForm((f) => {
      const items = [...f.items]; items[idx] = { ...items[idx], [field]: value };
      if (field === 'productId') { const p = products.find((x) => x.id === value); items[idx].productName = p?.name || ''; items[idx].unit = p?.unit || 'kg'; }
      return { ...f, items };
    });
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const course = courses.find((c) => c.id === form.courseId);
      await createMenuOrder({
        menuName: form.menuName, items: form.items.filter((i) => i.productId && i.quantity > 0),
        courseId: form.courseId || null, courseName: course?.name || null,
        type: mode === 'menu' ? 'menu' : 'course',
      }, user);
      setMode(null);
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const handleApprove = async (orderId) => { setSaving(true); try { await approveMenuOrder(orderId, user); } catch (e) { alert(e.message); } finally { setSaving(false); } };
  const handleCancel = async (orderId) => { if (!confirm('¿Cancelar y liberar stock?')) return; setSaving(true); try { await cancelMenuOrder(orderId, user); } catch (e) { alert(e.message); } finally { setSaving(false); } };

  const handleProposal = async () => {
    setSaving(true);
    try {
      await createMenuProposal({
        ...proposalForm,
        ingredients: proposalForm.ingredients.filter((i) => i.productId).map((i) => ({ ...i, totalQty: i.qtyPerServing * proposalForm.servings })),
      }, user);
      setMode(null);
      alert('Propuesta de menú enviada al administrador.');
    } catch (e) { alert(e.message); } finally { setSaving(false); }
  };

  const isExpired = (o) => {
    if (o.status !== 'reservado' || !o.expiresAt) return false;
    return new Date() > (o.expiresAt.toDate ? o.expiresAt.toDate() : new Date(o.expiresAt));
  };

  const columns = [
    { key: 'menuName', label: 'Orden', render: (r) => <span className="font-medium text-gray-800">{r.menuName || 'Sin nombre'}</span> },
    { key: 'orderType', label: 'Tipo', render: (r) => <span className="text-xs text-gray-500 capitalize">{r.orderType || 'manual'}</span> },
    { key: 'courseName', label: 'Curso', render: (r) => <span className="text-gray-500 text-xs">{r.courseName || '—'}</span> },
    { key: 'instructorName', label: 'Instructor', render: (r) => <span className="text-gray-500 text-xs">{r.instructorName}</span> },
    { key: 'items', label: 'Items', render: (r) => r.items?.length || 0 },
    { key: 'status', label: 'Estado', render: (r) => {
      const exp = isExpired(r);
      return <div>
        <span className={exp ? 'badge-gray' : MENU_ORDER_STATUS[r.status]?.color}>{exp ? 'Expirado' : MENU_ORDER_STATUS[r.status]?.label || r.status}</span>
        {r.status === 'reservado' && !exp && r.expiresAt && <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><Clock size={10} /> {formatDate(r.expiresAt)}</p>}
      </div>;
    }},
    { key: 'createdAt', label: 'Fecha', render: (r) => <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span> },
    { key: 'actions', label: '', render: (r) => r.status === 'reservado' ? (
      <div className="flex gap-2">
        {isAdmin && <button onClick={() => handleApprove(r.id)} disabled={saving} className="text-green-600 hover:text-green-800"><Check size={16} /></button>}
        <button onClick={() => handleCancel(r.id)} disabled={saving} className="text-red-400 hover:text-red-600"><XCircle size={16} /></button>
      </div>
    ) : null },
  ];

  return (
    <div>
      <PageHeader title="Órdenes de Menú" subtitle="Salidas de inventario con reserva de 6 horas">
        <button onClick={() => exportMenuOrdersXLSX(orders, profile?.displayName)} className="btn-secondary btn-sm"><Download size={16} /> Excel</button>
        {isInstructor && (
          <div className="flex gap-2">
            <button onClick={() => { setForm({ menuName: '', courseId: '', items: [] }); setMode('menu'); }} className="btn-primary btn-sm"><UtensilsCrossed size={16} /> Por Menú</button>
            <button onClick={() => { setForm({ menuName: '', courseId: '', items: [{ productId: '', productName: '', quantity: 0, unit: 'kg' }] }); setMode('course'); }} className="btn-secondary btn-sm"><BookOpen size={16} /> Por Curso</button>
            <button onClick={() => { setProposalForm({ name: '', servings: 1, ingredients: [{ productId: '', productName: '', qtyPerServing: 0 }], notes: '' }); setMode('proposal'); }} className="btn-secondary btn-sm"><Lightbulb size={16} /> Sugerir menú</button>
          </div>
        )}
      </PageHeader>

      <DataTable columns={columns} data={orders} searchField="menuName" searchPlaceholder="Buscar..."
        filters={[{ key: 'status', label: 'Estado', options: Object.entries(MENU_ORDER_STATUS).map(([k, v]) => ({ value: k, label: v.label })) }]}
        emptyMessage="Sin órdenes de menú" />

      {/* BY MENU modal */}
      <Modal open={mode === 'menu'} onClose={() => setMode(null)} title="Orden por Menú (explotar ingredientes)" wide>
        <div className="space-y-4">
          <div><label>Seleccionar menú existente</label>
            <select onChange={(e) => handleSelectMenu(e.target.value)} className="w-full">
              <option value="">Seleccionar...</option>
              {menus.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.ingredients?.length} ingredientes)</option>)}
            </select>
          </div>
          {form.items.length > 0 && (
            <div>
              <label>Ingredientes del menú (ajuste cantidades si necesario)</label>
              {form.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 mb-2 items-center">
                  <span className="flex-1 text-sm">{item.productName}</span>
                  <input type="number" min="0" step="0.1" value={item.quantity} onChange={(e) => updateManualItem(idx, 'quantity', Number(e.target.value))} className="w-24" />
                  <span className="text-xs text-gray-400">{item.unit}</span>
                </div>
              ))}
            </div>
          )}
          <div><label>Curso (opcional)</label>
            <select value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} className="w-full">
              <option value="">Sin curso</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-800">Stock se reservará por 6 horas.</div>
          <div className="flex justify-end gap-3 pt-4 border-t"><button onClick={() => setMode(null)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleCreate} disabled={saving || !form.items.length} className="btn-primary btn-sm">{saving ? 'Reservando...' : 'Crear orden'}</button>
          </div>
        </div>
      </Modal>

      {/* BY COURSE modal */}
      <Modal open={mode === 'course'} onClose={() => setMode(null)} title="Orden por Curso (selección manual)" wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label>Nombre</label><input value={form.menuName} onChange={(e) => setForm((f) => ({ ...f, menuName: e.target.value }))} placeholder="Ej: Práctica Grupo B" className="w-full" /></div>
            <div><label>Curso</label><select value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} className="w-full"><option value="">Seleccionar...</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          </div>
          <div><label>Productos</label>
            {form.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select value={item.productId} onChange={(e) => updateManualItem(idx, 'productId', e.target.value)} className="flex-1">
                  <option value="">Producto...</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Disp: {formatNumber(p.currentStock - (p.reservedStock || 0))})</option>)}
                </select>
                <input type="number" min="0" step="0.1" placeholder="Cant." value={item.quantity || ''} onChange={(e) => updateManualItem(idx, 'quantity', Number(e.target.value))} className="w-24" />
                {form.items.length > 1 && <button onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))} className="text-red-400 px-2">✕</button>}
              </div>
            ))}
            <button onClick={addManualItem} className="text-brand-600 text-sm hover:underline">+ Agregar</button>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t"><button onClick={() => setMode(null)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleCreate} disabled={saving || !form.menuName} className="btn-primary btn-sm">{saving ? 'Reservando...' : 'Crear orden'}</button>
          </div>
        </div>
      </Modal>

      {/* MENU PROPOSAL modal */}
      <Modal open={mode === 'proposal'} onClose={() => setMode(null)} title="Proponer nuevo menú al Admin" wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label>Nombre del menú</label><input value={proposalForm.name} onChange={(e) => setProposalForm((f) => ({ ...f, name: e.target.value }))} className="w-full" /></div>
            <div><label>Porciones</label><input type="number" min="1" value={proposalForm.servings} onChange={(e) => setProposalForm((f) => ({ ...f, servings: Number(e.target.value) }))} className="w-full" /></div>
          </div>
          <div><label>Ingredientes sugeridos</label>
            {proposalForm.ingredients.map((ing, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select value={ing.productId} onChange={(e) => {
                  const c = [...proposalForm.ingredients]; const p = products.find((x) => x.id === e.target.value);
                  c[idx] = { ...c[idx], productId: e.target.value, productName: p?.name || '' };
                  setProposalForm((f) => ({ ...f, ingredients: c }));
                }} className="flex-1"><option value="">Producto...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                <input type="number" min="0" step="0.01" placeholder="Cant/porción" value={ing.qtyPerServing || ''} onChange={(e) => {
                  const c = [...proposalForm.ingredients]; c[idx] = { ...c[idx], qtyPerServing: Number(e.target.value) };
                  setProposalForm((f) => ({ ...f, ingredients: c }));
                }} className="w-28" />
                {proposalForm.ingredients.length > 1 && <button onClick={() => setProposalForm((f) => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }))} className="text-red-400 px-2">✕</button>}
              </div>
            ))}
            <button onClick={() => setProposalForm((f) => ({ ...f, ingredients: [...f.ingredients, { productId: '', productName: '', qtyPerServing: 0 }] }))} className="text-brand-600 text-sm hover:underline">+ Agregar</button>
          </div>
          <div><label>Notas</label><textarea value={proposalForm.notes} onChange={(e) => setProposalForm((f) => ({ ...f, notes: e.target.value }))} className="w-full" rows="2" /></div>
          <div className="flex justify-end gap-3 pt-4 border-t"><button onClick={() => setMode(null)} className="btn-secondary btn-sm">Cancelar</button>
            <button onClick={handleProposal} disabled={saving || !proposalForm.name} className="btn-primary btn-sm">{saving ? 'Enviando...' : 'Enviar propuesta'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
