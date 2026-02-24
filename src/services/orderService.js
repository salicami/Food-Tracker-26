import {
  doc, collection, addDoc, runTransaction, serverTimestamp, updateDoc, Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';

/*
 * ORDER STATE MACHINE:
 * pending_admin → approved_admin (visible to provider)
 * approved_admin → accepted_vendor (provider accepts + delivery date < 48h)
 * accepted_vendor → active_for_validation (visible to aprendiz)
 * active_for_validation → validated (aprendiz submits, read-only)
 * validated → received (admin approves via reception validation)
 * Any → cancelled
 */

const VALID_TRANSITIONS = {
  pending_admin: ['approved_admin', 'cancelled'],
  approved_admin: ['accepted_vendor', 'cancelled'],
  accepted_vendor: ['active_for_validation', 'cancelled'],
  active_for_validation: ['validated', 'cancelled'],
  validated: ['received', 'cancelled'],
};

/**
 * Admin creates a purchase order (starts as pending_admin).
 */
export async function saveOrder({ supplierId, supplierName, items }, user) {
  if (!supplierId) throw new Error('Proveedor requerido.');
  const validItems = items?.filter((i) => i.productId && i.quantity > 0);
  if (!validItems?.length) throw new Error('Al menos un producto requerido.');
  const totalEstimated = validItems.reduce((sum, i) => sum + (i.quantity * (i.unitCost || 0)), 0);

  const ref = await addDoc(collection(db, 'purchase_orders'), {
    supplierId, supplierName: supplierName || 'N/A',
    status: 'pending_admin',
    items: validItems, totalEstimated,
    createdAt: serverTimestamp(), createdBy: user.uid,
    deliveryDate: null, receivedAt: null, receivedBy: null,
    validatedAt: null, validatedBy: null,
    isSubOrder: false, parentOrderId: null,
  });
  return ref.id;
}

/**
 * Admin transitions order status.
 */
export async function updateOrderStatus({ orderId, status }, user) {
  if (!orderId || !status) throw new Error('orderId y status requeridos.');
  const orderRef = doc(db, 'purchase_orders', orderId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) throw new Error('Orden no encontrada.');
    const current = snap.data().status;
    const allowed = VALID_TRANSITIONS[current];
    if (!allowed?.includes(status)) throw new Error(`No se puede cambiar de "${current}" a "${status}".`);

    tx.update(orderRef, {
      status,
      ...(status === 'cancelled' ? { cancelledAt: serverTimestamp(), cancelledBy: user.uid } : {}),
    });

    addAuditInTransaction(tx, {
      action: 'order_status_change', col: 'purchase_orders', documentId: orderId,
      before: { status: current }, after: { status },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Provider accepts order — must include delivery date within 48 hours.
 */
export async function providerAcceptOrder(orderId, deliveryDateStr, user) {
  if (!deliveryDateStr) throw new Error('Fecha de entrega requerida.');
  const deliveryDate = new Date(deliveryDateStr);
  const maxDate = new Date();
  maxDate.setHours(maxDate.getHours() + 48);
  if (deliveryDate > maxDate) throw new Error('La fecha de entrega debe ser dentro de las próximas 48 horas.');
  if (deliveryDate < new Date()) throw new Error('La fecha de entrega no puede ser en el pasado.');

  const orderRef = doc(db, 'purchase_orders', orderId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) throw new Error('Orden no encontrada.');
    if (snap.data().status !== 'approved_admin') throw new Error('Solo se pueden aceptar órdenes aprobadas.');

    tx.update(orderRef, {
      status: 'accepted_vendor',
      deliveryDate: Timestamp.fromDate(deliveryDate),
      providerAcceptedAt: serverTimestamp(),
      providerAcceptedBy: user.uid,
    });

    addAuditInTransaction(tx, {
      action: 'order_provider_accepted', col: 'purchase_orders', documentId: orderId,
      after: { status: 'accepted_vendor', deliveryDate: deliveryDateStr },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Provider modifies order (reduce only) — creates sub-order.
 */
export async function providerModifyOrder(orderId, modifiedItems, deliveryDateStr, user) {
  if (!deliveryDateStr) throw new Error('Fecha de entrega requerida.');
  const deliveryDate = new Date(deliveryDateStr);
  const maxDate = new Date(); maxDate.setHours(maxDate.getHours() + 48);
  if (deliveryDate > maxDate) throw new Error('Fecha de entrega debe ser dentro de 48 horas.');

  const orderRef = doc(db, 'purchase_orders', orderId);

  await runTransaction(db, async (tx) => {
    // === READ ===
    const snap = await tx.get(orderRef);
    if (!snap.exists()) throw new Error('Orden no encontrada.');
    const order = snap.data();
    if (order.status !== 'approved_admin') throw new Error('Solo se pueden modificar órdenes aprobadas.');

    // === COMPUTE ===
    const remainderItems = [];
    const acceptedItems = [];
    for (const original of order.items) {
      const modified = modifiedItems.find((m) => m.productId === original.productId);
      const newQty = modified ? modified.quantity : original.quantity;
      if (newQty > original.quantity) throw new Error(`No puede aumentar la cantidad de ${original.productName}.`);
      acceptedItems.push({ ...original, quantity: newQty });
      const diff = original.quantity - newQty;
      if (diff > 0) remainderItems.push({ ...original, quantity: diff });
    }

    // === ALL WRITES ===
    const newTotal = acceptedItems.reduce((sum, i) => sum + (i.quantity * (i.unitCost || 0)), 0);
    tx.update(orderRef, {
      status: 'accepted_vendor', items: acceptedItems, totalEstimated: newTotal,
      deliveryDate: Timestamp.fromDate(deliveryDate),
      providerModifiedAt: serverTimestamp(), providerModifiedBy: user.uid,
    });

    if (remainderItems.length > 0) {
      const subTotal = remainderItems.reduce((sum, i) => sum + (i.quantity * (i.unitCost || 0)), 0);
      const subRef = doc(collection(db, 'purchase_orders'));
      tx.set(subRef, {
        supplierId: '', supplierName: 'Sin asignar (sub-orden)',
        status: 'pending_admin', items: remainderItems, totalEstimated: subTotal,
        createdAt: serverTimestamp(), createdBy: user.uid,
        deliveryDate: null, receivedAt: null, receivedBy: null,
        validatedAt: null, validatedBy: null,
        isSubOrder: true, parentOrderId: orderId,
      });

      addAuditInTransaction(tx, {
        action: 'sub_order_created', col: 'purchase_orders', documentId: subRef.id,
        after: { parentOrderId: orderId, items: remainderItems.length },
        userId: user.uid, userName: user.displayName || user.email,
      });
    }

    addAuditInTransaction(tx, {
      action: 'order_provider_modified', col: 'purchase_orders', documentId: orderId,
      before: { items: order.items.length }, after: { items: acceptedItems.length, hasSubOrder: remainderItems.length > 0 },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}
