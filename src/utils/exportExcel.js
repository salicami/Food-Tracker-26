import * as XLSX from 'xlsx';

/**
 * Builds an Excel workbook with standard SENA institutional headers:
 * Row 1: "CENTRO DE COMERCIO Y SERVICIOS" (merged A1:E1, centered)
 * Row 2: "REGIONAL DE CALDAS" (merged A2:E2, centered)
 * Row 3: "Gen: {userName} - Fecha: dd/mm/yyyy hh:mm" (centered, italic)
 * Row 4: empty
 * Row 5+: Table headers (bold) + data
 */
function buildWorkbook(data, columns, { title, userName }) {
  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const colCount = columns.length;
  const lastCol = XLSX.utils.encode_col(colCount - 1);

  // Build rows
  const rows = [];
  rows.push(['CENTRO DE COMERCIO Y SERVICIOS']);
  rows.push(['REGIONAL DE CALDAS']);
  rows.push([`Gen: ${userName || 'Admin'} - Fecha: ${dateStr}`]);
  rows.push([]); // blank row
  rows.push(columns.map((c) => c.label)); // headers

  for (const row of data) {
    rows.push(
      columns.map((c) => {
        if (c.accessor) return c.accessor(row);
        let val = row[c.key];
        if (val?.toDate) val = val.toDate().toISOString();
        return val ?? '';
      })
    );
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Merge cells for header rows
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } }, // A1:E1
    { s: { r: 1, c: 0 }, e: { r: 1, c: colCount - 1 } }, // A2:E2
    { s: { r: 2, c: 0 }, e: { r: 2, c: colCount - 1 } }, // A3:E3
  ];

  // Column widths
  ws['!cols'] = columns.map((c) => ({ wch: c.width || 18 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title || 'Reporte');
  return wb;
}

function downloadWorkbook(wb, filename) {
  XLSX.writeFile(wb, filename);
}

/**
 * Export products inventory as XLSX with SENA headers
 */
export function exportProductsXLSX(products, userName) {
  const wb = buildWorkbook(
    products,
    [
      { key: 'name', label: 'Producto', width: 25 },
      { key: 'category', label: 'Categoría', width: 14 },
      { key: 'unit', label: 'Unidad', width: 10 },
      { key: 'currentStock', label: 'Stock Actual', width: 14 },
      { key: 'minStock', label: 'Stock Mínimo', width: 14 },
      { key: 'cost', label: 'Costo Unitario', width: 16 },
      {
        key: 'status', label: 'Estado', width: 12,
        accessor: (r) => r.currentStock <= 0 ? 'Agotado' : r.currentStock <= r.minStock ? 'Bajo' : 'OK',
      },
    ],
    { title: 'Inventario', userName }
  );
  downloadWorkbook(wb, `inventario-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export movements as XLSX with SENA headers
 */
export function exportMovementsXLSX(movements, userName) {
  const wb = buildWorkbook(
    movements,
    [
      { key: 'productName', label: 'Producto', width: 25 },
      { key: 'type', label: 'Tipo', width: 12 },
      { key: 'quantity', label: 'Cantidad', width: 12 },
      { key: 'previousStock', label: 'Stock Previo', width: 14 },
      { key: 'newStock', label: 'Stock Resultante', width: 16 },
      { key: 'reason', label: 'Razón', width: 30 },
      {
        key: 'createdAt', label: 'Fecha', width: 20,
        accessor: (r) => {
          const d = r.createdAt?.toDate ? r.createdAt.toDate() : new Date(r.createdAt);
          return d.toISOString();
        },
      },
    ],
    { title: 'Movimientos', userName }
  );
  downloadWorkbook(wb, `movimientos-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export orders as XLSX with SENA headers
 */
export function exportOrdersXLSX(orders, userName) {
  const flat = [];
  for (const order of orders) {
    for (const item of (order.items || [])) {
      flat.push({
        orderId: order.id?.slice(0, 8),
        supplier: order.supplierName,
        status: order.status,
        product: item.productName,
        quantity: item.quantity,
        unitCost: item.unitCost,
        subtotal: item.quantity * (item.unitCost || 0),
      });
    }
  }
  const wb = buildWorkbook(
    flat,
    [
      { key: 'orderId', label: 'Orden', width: 12 },
      { key: 'supplier', label: 'Proveedor', width: 22 },
      { key: 'status', label: 'Estado', width: 18 },
      { key: 'product', label: 'Producto', width: 25 },
      { key: 'quantity', label: 'Cantidad', width: 12 },
      { key: 'unitCost', label: 'Costo Unit.', width: 14 },
      { key: 'subtotal', label: 'Subtotal', width: 14 },
    ],
    { title: 'Órdenes de Compra', userName }
  );
  downloadWorkbook(wb, `ordenes-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Generic export helper for any data
 */
export function exportGenericXLSX(data, columns, filename, userName) {
  const wb = buildWorkbook(data, columns, { title: filename, userName });
  downloadWorkbook(wb, `${filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export reception validations as XLSX with SENA headers
 */
export function exportValidationsXLSX(validations, userName) {
  const flat = [];
  for (const v of validations) {
    for (const item of (v.items || [])) {
      flat.push({
        orderId: v.orderId?.slice(0, 8),
        validador: v.validatedByName,
        curso: v.courseName,
        producto: item.productName,
        ordenado: item.orderedQty,
        recibido: item.receivedQty,
        diferencia: item.difference,
        novedad: item.notes || '',
        estado: v.status,
      });
    }
  }
  const wb = buildWorkbook(
    flat,
    [
      { key: 'orderId', label: 'Orden', width: 12 },
      { key: 'validador', label: 'Validador', width: 20 },
      { key: 'curso', label: 'Curso', width: 18 },
      { key: 'producto', label: 'Producto', width: 22 },
      { key: 'ordenado', label: 'Ordenado', width: 12 },
      { key: 'recibido', label: 'Recibido', width: 12 },
      { key: 'diferencia', label: 'Diferencia', width: 12 },
      { key: 'novedad', label: 'Novedad', width: 20 },
      { key: 'estado', label: 'Estado', width: 16 },
    ],
    { title: 'Validaciones', userName }
  );
  downloadWorkbook(wb, `validaciones-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export menu orders as XLSX with SENA headers
 */
export function exportMenuOrdersXLSX(orders, userName) {
  const flat = [];
  for (const o of orders) {
    for (const item of (o.items || [])) {
      flat.push({
        orden: o.menuName || 'Sin nombre',
        tipo: o.orderType || 'manual',
        curso: o.courseName || '—',
        instructor: o.instructorName,
        producto: item.productName,
        cantidad: item.quantity,
        unidad: item.unit || 'kg',
        estado: o.status,
      });
    }
  }
  const wb = buildWorkbook(
    flat,
    [
      { key: 'orden', label: 'Orden', width: 22 },
      { key: 'tipo', label: 'Tipo', width: 10 },
      { key: 'curso', label: 'Curso', width: 18 },
      { key: 'instructor', label: 'Instructor', width: 20 },
      { key: 'producto', label: 'Producto', width: 22 },
      { key: 'cantidad', label: 'Cantidad', width: 12 },
      { key: 'unidad', label: 'Unidad', width: 10 },
      { key: 'estado', label: 'Estado', width: 14 },
    ],
    { title: 'Órdenes de Menú', userName }
  );
  downloadWorkbook(wb, `ordenes-menu-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export audit log as XLSX with SENA headers
 */
export function exportAuditXLSX(logs, userName) {
  const wb = buildWorkbook(
    logs,
    [
      { key: 'action', label: 'Acción', width: 24 },
      { key: 'collection', label: 'Colección', width: 18 },
      { key: 'documentId', label: 'Documento', width: 14 },
      { key: 'userName', label: 'Usuario', width: 20 },
      { key: 'reason', label: 'Razón', width: 24, accessor: (r) => r.reason || '—' },
      { key: 'before', label: 'Antes', width: 22, accessor: (r) => r.before ? JSON.stringify(r.before) : '—' },
      { key: 'after', label: 'Después', width: 22, accessor: (r) => r.after ? JSON.stringify(r.after) : '—' },
      { key: 'timestamp', label: 'Fecha', width: 20, accessor: (r) => {
        const d = r.timestamp?.toDate ? r.timestamp.toDate() : new Date(r.timestamp);
        return d.toISOString();
      }},
    ],
    { title: 'Auditoría', userName }
  );
  downloadWorkbook(wb, `auditoria-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export menu proposals as XLSX with SENA headers
 */
export function exportProposalsXLSX(proposals, userName) {
  const flat = [];
  for (const p of proposals) {
    for (const ing of (p.ingredients || [])) {
      flat.push({
        menu: p.name,
        proponente: p.proposedByName,
        porciones: p.servings,
        ingrediente: ing.productName,
        cantPorcion: ing.qtyPerServing,
        total: ing.totalQty,
        estado: p.status,
      });
    }
  }
  const wb = buildWorkbook(
    flat,
    [
      { key: 'menu', label: 'Menú Propuesto', width: 22 },
      { key: 'proponente', label: 'Proponente', width: 20 },
      { key: 'porciones', label: 'Porciones', width: 12 },
      { key: 'ingrediente', label: 'Ingrediente', width: 22 },
      { key: 'cantPorcion', label: 'Cant/Porción', width: 14 },
      { key: 'total', label: 'Total', width: 12 },
      { key: 'estado', label: 'Estado', width: 14 },
    ],
    { title: 'Propuestas de Menú', userName }
  );
  downloadWorkbook(wb, `propuestas-menu-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
