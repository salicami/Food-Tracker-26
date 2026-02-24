import {
  collection, doc, addDoc, runTransaction, serverTimestamp, updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';

/**
 * Aprendiz creates a reception validation.
 * Only for orders in status 'active_for_validation'.
 * Quantities must be <= ordered.
 */
export async function createReceptionValidation({ orderId, items, notes }, user, courseInfo) {
  if (!orderId) throw new Error('Orden requerida.');
  if (!items?.length) throw new Error('Items requeridos.');

  for (const item of items) {
    if (item.receivedQty > item.orderedQty) {
      throw new Error(`Cantidad recibida de ${item.productName} (${item.receivedQty}) no puede superar la ordenada (${item.orderedQty}).`);
    }
    if (item.receivedQty < 0) throw new Error('Cantidad recibida no puede ser negativa.');
  }

  const ref = await addDoc(collection(db, 'reception_validations'), {
    orderId,
    items: items.map((i) => ({
      productId: i.productId, productName: i.productName,
      orderedQty: i.orderedQty, receivedQty: i.receivedQty,
      difference: i.orderedQty - i.receivedQty, notes: i.notes || '',
    })),
    notes: notes || '',
    status: 'pendiente_instructor',
    isEditable: false, // once submitted, locked for this user
    validatedBy: user.uid,
    validatedByName: user.displayName || user.email,
    courseName: courseInfo?.courseName || 'Sin curso asignado',
    courseId: courseInfo?.courseId || null,
    validatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    reviewedByInstructor: null, instructorReviewAt: null, instructorNotes: '',
    approvedByAdmin: null, adminApprovalAt: null, adminNotes: '',
  });

  // Mark order as validated (read-only for aprendiz from now on)
  await updateDoc(doc(db, 'purchase_orders', orderId), {
    status: 'validated',
    validatedAt: serverTimestamp(),
    validatedBy: user.uid,
  });

  return ref.id;
}

/**
 * Instructor reviews — reads-before-writes.
 */
export async function instructorReviewValidation(validationId, { approved, notes }, user) {
  const valRef = doc(db, 'reception_validations', validationId);

  await runTransaction(db, async (tx) => {
    // === READ ===
    const valDoc = await tx.get(valRef);
    if (!valDoc.exists()) throw new Error('Validación no encontrada.');
    const val = valDoc.data();
    if (val.status !== 'pendiente_instructor') throw new Error('Solo se pueden revisar validaciones pendientes de instructor.');

    // === WRITE ===
    tx.update(valRef, {
      status: approved ? 'pendiente_admin' : 'rechazada',
      reviewedByInstructor: user.uid,
      instructorReviewAt: serverTimestamp(),
      instructorNotes: notes || '',
    });

    addAuditInTransaction(tx, {
      action: 'validation_instructor_review', col: 'reception_validations',
      documentId: validationId, after: { approved, reviewedBy: user.uid },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Admin approves validation → executes inventory entry.
 * FIXED: ALL reads before ALL writes.
 */
export async function adminApproveValidation(validationId, user) {
  const valRef = doc(db, 'reception_validations', validationId);

  await runTransaction(db, async (tx) => {
    // === ALL READS FIRST ===
    const valDoc = await tx.get(valRef);
    if (!valDoc.exists()) throw new Error('Validación no encontrada.');
    const val = valDoc.data();
    if (val.status !== 'pendiente_admin') throw new Error('Solo se pueden aprobar validaciones revisadas por instructor.');

    // Read all product docs upfront
    const productReads = [];
    for (const item of val.items) {
      if (item.receivedQty <= 0) continue;
      const ref = doc(db, 'products', item.productId);
      const snap = await tx.get(ref);
      if (!snap.exists()) continue;
      productReads.push({ ref, data: snap.data(), item });
    }

    // Read the order doc if exists
    let orderRef = null;
    if (val.orderId) {
      orderRef = doc(db, 'purchase_orders', val.orderId);
      await tx.get(orderRef); // just to register the read
    }

    // === ALL WRITES AFTER ===
    for (const { ref, data: product, item } of productReads) {
      const newStock = product.currentStock + item.receivedQty;
      tx.update(ref, { currentStock: newStock, updatedAt: serverTimestamp(), updatedBy: user.uid });

      const movRef = doc(collection(db, 'inventory_movements'));
      tx.set(movRef, {
        productId: item.productId, productName: item.productName, type: 'entrada',
        quantity: item.receivedQty, previousStock: product.currentStock, newStock,
        reason: `Recepción validada (Orden: ${val.orderId?.slice(0, 8)})`,
        orderId: val.orderId, courseId: null,
        createdAt: serverTimestamp(), createdBy: user.uid,
      });
    }

    if (orderRef) {
      tx.update(orderRef, { status: 'received', receivedAt: serverTimestamp(), receivedBy: user.uid });
    }

    tx.update(valRef, {
      status: 'aprobada', approvedByAdmin: user.uid,
      adminApprovalAt: serverTimestamp(), adminNotes: 'Aprobada — inventario actualizado',
    });

    addAuditInTransaction(tx, {
      action: 'validation_admin_approved', col: 'reception_validations',
      documentId: validationId, after: { status: 'aprobada', items: productReads.length },
      userId: user.uid, userName: user.displayName || user.email,
    });
  });
}

/**
 * Admin rejects a validation.
 */
export async function adminRejectValidation(validationId, notes, user) {
  await updateDoc(doc(db, 'reception_validations', validationId), {
    status: 'rechazada', approvedByAdmin: user.uid,
    adminApprovalAt: serverTimestamp(),
    adminNotes: notes || 'Rechazada por administrador',
  });
}
