import {
  collection, doc, runTransaction, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';

const HOLD_HOURS = 6;

/**
 * Instructor creates a menu order — reads-before-writes.
 */
export async function createMenuOrder({ menuName, items, courseId, courseName, type }, user) {
  if (!items?.length) throw new Error('Al menos un producto requerido.');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + HOLD_HOURS);

  await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const productReads = [];
    for (const item of items) {
      const ref = doc(db, 'products', item.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error(`Producto ${item.productName} no encontrado.`);
      productReads.push({ ref, data: snap.data(), item });
    }

    // === VALIDATE ===
    for (const { data: product, item } of productReads) {
      const available = product.currentStock - (product.reservedStock || 0);
      if (available < item.quantity) {
        throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${available}, solicitado: ${item.quantity}`);
      }
    }

    // === ALL WRITES ===
    for (const { ref, data: product, item } of productReads) {
      tx.update(ref, {
        reservedStock: (product.reservedStock || 0) + item.quantity,
        updatedAt: serverTimestamp(),
      });
    }

    const orderRef = doc(collection(db, 'menu_orders'));
    tx.set(orderRef, {
      menuName: menuName || 'Orden de menú',
      courseId: courseId || null,
      courseName: courseName || null,
      orderType: type || 'manual', // 'menu' | 'course' | 'manual'
      items: items.map((i) => ({
        productId: i.productId, productName: i.productName,
        quantity: i.quantity, unit: i.unit || 'kg',
      })),
      status: 'reservado',
      instructorId: user.uid,
      instructorName: user.displayName || user.email,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresAt),
      approvedAt: null, approvedBy: null, executedAt: null,
    });

    addAuditInTransaction(tx, {
      action: 'menu_order_created', col: 'menu_orders', documentId: orderRef.id,
      after: { menuName, items: items.length, type, expiresAt: expiresAt.toISOString() },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Admin approves — reads-before-writes.
 */
export async function approveMenuOrder(orderId, user) {
  const orderRef = doc(db, 'menu_orders', orderId);

  await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const orderDoc = await tx.get(orderRef);
    if (!orderDoc.exists()) throw new Error('Orden no encontrada.');
    const order = orderDoc.data();
    if (order.status !== 'reservado') throw new Error('Solo se pueden aprobar órdenes reservadas.');

    const productReads = [];
    for (const item of order.items) {
      const ref = doc(db, 'products', item.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) continue;
      productReads.push({ ref, data: snap.data(), item });
    }

    // === ALL WRITES ===
    for (const { ref, data: product, item } of productReads) {
      tx.update(ref, {
        currentStock: product.currentStock - item.quantity,
        reservedStock: Math.max(0, (product.reservedStock || 0) - item.quantity),
        updatedAt: serverTimestamp(), updatedBy: user.uid,
      });

      const movRef = doc(collection(db, 'inventory_movements'));
      tx.set(movRef, {
        productId: item.productId, productName: item.productName, type: 'salida',
        quantity: item.quantity, previousStock: product.currentStock,
        newStock: product.currentStock - item.quantity,
        reason: `Orden de menú: ${order.menuName}`, courseId: order.courseId,
        orderId, createdAt: serverTimestamp(), createdBy: user.uid,
      });
    }

    tx.update(orderRef, {
      status: 'ejecutado', approvedAt: serverTimestamp(),
      approvedBy: user.uid, executedAt: serverTimestamp(),
    });

    addAuditInTransaction(tx, {
      action: 'menu_order_approved', col: 'menu_orders', documentId: orderId,
      before: { status: 'reservado' }, after: { status: 'ejecutado' },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Cancel — reads-before-writes.
 */
export async function cancelMenuOrder(orderId, user) {
  const orderRef = doc(db, 'menu_orders', orderId);

  await runTransaction(db, async (tx) => {
    // === ALL READS ===
    const orderDoc = await tx.get(orderRef);
    if (!orderDoc.exists()) throw new Error('Orden no encontrada.');
    const order = orderDoc.data();
    if (order.status !== 'reservado') throw new Error('Solo se pueden cancelar órdenes reservadas.');

    const productReads = [];
    for (const item of order.items) {
      const ref = doc(db, 'products', item.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) continue;
      productReads.push({ ref, data: snap.data(), item });
    }

    // === ALL WRITES ===
    for (const { ref, data: product, item } of productReads) {
      tx.update(ref, {
        reservedStock: Math.max(0, (product.reservedStock || 0) - item.quantity),
        updatedAt: serverTimestamp(),
      });
    }

    tx.update(orderRef, { status: 'cancelada', cancelledAt: serverTimestamp(), cancelledBy: user.uid });
  });
}
