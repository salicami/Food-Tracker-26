import {
  doc, collection, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';

/**
 * Update stock via transaction — reads-before-writes pattern.
 */
export async function updateStock({ productId, type, quantity, reason, courseId, orderId }, user) {
  if (!productId) throw new Error('Producto requerido.');
  if (!['entrada', 'salida', 'ajuste'].includes(type)) throw new Error('Tipo inválido.');
  if (!quantity || quantity <= 0) throw new Error('Cantidad debe ser mayor a 0.');
  if (!reason?.trim()) throw new Error('Razón requerida.');

  const productRef = doc(db, 'products', productId);

  return await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const productDoc = await tx.get(productRef);
    if (!productDoc.exists()) throw new Error('Producto no encontrado.');
    const product = productDoc.data();
    const previousStock = product.currentStock;

    // === COMPUTE ===
    let newStock;
    switch (type) {
      case 'entrada': newStock = previousStock + quantity; break;
      case 'salida':  newStock = previousStock - quantity; break;
      case 'ajuste':  newStock = quantity; break;
    }
    if (newStock < 0) throw new Error(`Stock insuficiente. Actual: ${previousStock}, solicitado: ${quantity}`);

    // === ALL WRITES ===
    tx.update(productRef, { currentStock: newStock, updatedAt: serverTimestamp(), updatedBy: user.uid });

    const movRef = doc(collection(db, 'inventory_movements'));
    tx.set(movRef, {
      productId, productName: product.name, type, quantity,
      previousStock, newStock, reason: reason.trim(),
      courseId: courseId || null, orderId: orderId || null,
      createdAt: serverTimestamp(), createdBy: user.uid,
    });

    addAuditInTransaction(tx, {
      action: 'stock_update', col: 'products', documentId: productId,
      before: { currentStock: previousStock }, after: { currentStock: newStock },
      userId: user.uid, userName: user.displayName || user.email,
    });

    return { previousStock, newStock, productName: product.name };
  });
}

/**
 * Admin stock override — sets stock to exact value with mandatory reason.
 * Creates full audit trail.
 */
export async function adminStockOverride({ productId, newValue, reason }, user) {
  if (!productId) throw new Error('Producto requerido.');
  if (newValue == null || newValue < 0) throw new Error('Valor debe ser >= 0.');
  if (!reason?.trim()) throw new Error('Razón obligatoria para override.');

  const productRef = doc(db, 'products', productId);

  return await runTransaction(db, async (tx) => {
    // === READ ===
    const productDoc = await tx.get(productRef);
    if (!productDoc.exists()) throw new Error('Producto no encontrado.');
    const product = productDoc.data();
    const previousStock = product.currentStock;

    // === WRITES ===
    tx.update(productRef, { currentStock: newValue, updatedAt: serverTimestamp(), updatedBy: user.uid });

    const movRef = doc(collection(db, 'inventory_movements'));
    tx.set(movRef, {
      productId, productName: product.name, type: 'ajuste', quantity: Math.abs(newValue - previousStock),
      previousStock, newStock: newValue, reason: `[OVERRIDE] ${reason.trim()}`,
      courseId: null, orderId: null, createdAt: serverTimestamp(), createdBy: user.uid,
    });

    addAuditInTransaction(tx, {
      action: 'admin_stock_override', col: 'products', documentId: productId,
      before: { currentStock: previousStock },
      after: { currentStock: newValue },
      reason: reason.trim(),
      userId: user.uid, userName: user.displayName || user.email,
    });

    return { previousStock, newStock: newValue, productName: product.name };
  });
}

/**
 * Allocate to course — reads-before-writes.
 */
export async function allocateToCourse({ courseId, items }, user) {
  if (!courseId) throw new Error('Curso requerido.');
  const validItems = items?.filter((i) => i.productId && i.qty > 0);
  if (!validItems?.length) throw new Error('Al menos un producto requerido.');

  const courseRef = doc(db, 'courses', courseId);

  await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const courseDoc = await tx.get(courseRef);
    if (!courseDoc.exists()) throw new Error('Curso no encontrado.');
    const course = courseDoc.data();

    const productReads = [];
    for (const item of validItems) {
      const ref = doc(db, 'products', item.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error(`Producto ${item.productId} no encontrado.`);
      productReads.push({ ref, data: snap.data(), item });
    }

    // === COMPUTE ===
    const allocated = [...(course.allocatedProducts || [])];
    for (const { data: product, item } of productReads) {
      const newStock = product.currentStock - item.qty;
      if (newStock < 0) throw new Error(`Stock insuficiente para ${product.name}.`);
    }

    // === ALL WRITES ===
    for (const { ref, data: product, item } of productReads) {
      const newStock = product.currentStock - item.qty;
      tx.update(ref, { currentStock: newStock, updatedAt: serverTimestamp(), updatedBy: user.uid });

      const movRef = doc(collection(db, 'inventory_movements'));
      tx.set(movRef, {
        productId: item.productId, productName: product.name, type: 'salida', quantity: item.qty,
        previousStock: product.currentStock, newStock,
        reason: `Asignación a curso: ${course.name}`, courseId, orderId: null,
        createdAt: serverTimestamp(), createdBy: user.uid,
      });

      const idx = allocated.findIndex((a) => a.productId === item.productId);
      if (idx >= 0) allocated[idx].allocatedQty += item.qty;
      else allocated.push({ productId: item.productId, productName: product.name, allocatedQty: item.qty, usedQty: 0 });
    }

    tx.update(courseRef, { allocatedProducts: allocated });

    addAuditInTransaction(tx, {
      action: 'course_allocation', col: 'courses', documentId: courseId,
      after: { items: validItems.length, courseName: course.name },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Apply menu discount — reads-before-writes.
 */
export async function applyMenuDiscount({ menuId }, user) {
  if (!menuId) throw new Error('Menú requerido.');
  const menuRef = doc(db, 'menus', menuId);

  await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const menuDoc = await tx.get(menuRef);
    if (!menuDoc.exists()) throw new Error('Menú no encontrado.');
    const menu = menuDoc.data();
    if (menu.autoDiscountApplied) throw new Error('El descuento ya fue aplicado.');

    const ingredientReads = [];
    for (const ing of menu.ingredients) {
      const ref = doc(db, 'products', ing.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error(`Producto ${ing.productName} no encontrado.`);
      ingredientReads.push({ ref, data: snap.data(), ing });
    }

    // === VALIDATE ===
    for (const { data: product, ing } of ingredientReads) {
      if (product.currentStock - ing.totalQty < 0) {
        throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${product.currentStock}, necesario: ${ing.totalQty}`);
      }
    }

    // === ALL WRITES ===
    for (const { ref, data: product, ing } of ingredientReads) {
      const newStock = product.currentStock - ing.totalQty;
      tx.update(ref, { currentStock: newStock, updatedAt: serverTimestamp(), updatedBy: user.uid });
      const movRef = doc(collection(db, 'inventory_movements'));
      tx.set(movRef, {
        productId: ing.productId, productName: ing.productName, type: 'salida', quantity: ing.totalQty,
        previousStock: product.currentStock, newStock, reason: `Menú: ${menu.name}`,
        courseId: null, orderId: null, createdAt: serverTimestamp(), createdBy: user.uid,
      });
    }

    tx.update(menuRef, { autoDiscountApplied: true });

    addAuditInTransaction(tx, {
      action: 'menu_discount', col: 'menus', documentId: menuId,
      after: { menuName: menu.name, ingredients: menu.ingredients.length },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}
