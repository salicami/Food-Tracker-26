export const ROLES = {
  admin: { label: 'Administrador', color: 'badge-red' },
  instructor: { label: 'Instructor', color: 'badge-green' },
  aprendiz: { label: 'Aprendiz', color: 'badge-blue' },
  proveedor: { label: 'Proveedor', color: 'badge-yellow' },
};

export const CATEGORIES = ['proteína', 'vegetal', 'lácteo', 'grano', 'otro'];
export const UNITS = ['kg', 'lb', 'unidad', 'litro'];

/** ORDER STATE MACHINE */
export const ORDER_STATUS = {
  pending_admin:          { label: 'Pendiente Admin',     color: 'badge-gray',   step: 1 },
  approved_admin:         { label: 'Aprobada',            color: 'badge-blue',   step: 2 },
  accepted_vendor:        { label: 'Aceptada Proveedor',  color: 'badge-yellow', step: 3 },
  active_for_validation:  { label: 'En Validación',       color: 'badge-blue',   step: 4 },
  validated:              { label: 'Validada',            color: 'badge-green',  step: 5 },
  received:               { label: 'Recibida',            color: 'badge-green',  step: 6 },
  cancelled:              { label: 'Cancelada',           color: 'badge-red',    step: 0 },
};

export const REQUEST_STATUS = {
  pendiente:  { label: 'Pendiente',  color: 'badge-yellow' },
  aprobada:   { label: 'Aprobada',   color: 'badge-green' },
  rechazada:  { label: 'Rechazada',  color: 'badge-red' },
  modificada: { label: 'Modificada', color: 'badge-blue' },
};

export const MENU_ORDER_STATUS = {
  reservado: { label: 'Reservado (6h)', color: 'badge-yellow' },
  ejecutado: { label: 'Ejecutado',      color: 'badge-green' },
  cancelada: { label: 'Cancelado',      color: 'badge-red' },
};

export const VALIDATION_STATUS = {
  pendiente_instructor: { label: 'Pendiente Instructor', color: 'badge-yellow' },
  pendiente_admin:      { label: 'Pendiente Admin',      color: 'badge-blue' },
  aprobada:             { label: 'Aprobada',             color: 'badge-green' },
  rechazada:            { label: 'Rechazada',            color: 'badge-red' },
};

export const PROPOSAL_STATUS = {
  pendiente: { label: 'Pendiente', color: 'badge-yellow' },
  aprobada:  { label: 'Aprobada',  color: 'badge-green' },
  rechazada: { label: 'Rechazada', color: 'badge-red' },
};

export const MOVEMENT_TYPES = {
  entrada: { label: 'Entrada', color: 'text-green-600' },
  salida:  { label: 'Salida',  color: 'text-red-600' },
  ajuste:  { label: 'Ajuste',  color: 'text-yellow-600' },
};

export const ROLE_HOME = {
  admin: '/',
  instructor: '/',
  aprendiz: '/validations',
  proveedor: '/provider',
};

export function formatDate(ts) {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('es-CO', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}
export function formatDateShort(ts) {
  if (!ts) return '—';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
export function formatNumber(n) { return n == null ? '—' : new Intl.NumberFormat('es-CO').format(n); }
export function formatCurrency(n) { return n == null ? '—' : new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',minimumFractionDigits:0}).format(n); }
export function isSunday() { return new Date().getDay() === 0; }
