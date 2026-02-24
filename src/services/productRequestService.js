import {
  collection, doc, addDoc, updateDoc, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';

/**
 * Instructor creates a product request (not a product directly)
 */
export async function createProductRequest({ name, category, unit, minStock, cost, notes }, user) {
  if (!name?.trim()) throw new Error('Nombre requerido.');

  const ref = await addDoc(collection(db, 'product_requests'), {
    name: name.trim(),
    category: category || 'otro',
    unit: unit || 'kg',
    minStock: minStock || 0,
    cost: cost || 0,
    notes: notes || '',
    status: 'pendiente',
    requestedBy: user.uid,
    requestedByName: user.displayName || user.email,
    createdAt: serverTimestamp(),
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: '',
  });

  return ref.id;
}

/**
 * Admin approves a product request → creates the actual product
 */
export async function approveProductRequest(requestId, modifications, user) {
  const reqRef = doc(db, 'product_requests', requestId);

  await runTransaction(db, async (transaction) => {
    const reqDoc = await transaction.get(reqRef);
    if (!reqDoc.exists()) throw new Error('Solicitud no encontrada.');
    const req = reqDoc.data();
    if (req.status !== 'pendiente') throw new Error('Solo se pueden aprobar solicitudes pendientes.');

    const productData = {
      name: modifications?.name || req.name,
      category: modifications?.category || req.category,
      unit: modifications?.unit || req.unit,
      currentStock: 0,
      minStock: modifications?.minStock ?? req.minStock,
      cost: modifications?.cost ?? req.cost,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
      createdFromRequest: requestId,
    };

    // Create the actual product
    const productRef = doc(collection(db, 'products'));
    transaction.set(productRef, productData);

    // Update request status
    const hasModifications = modifications && Object.keys(modifications).length > 0;
    transaction.update(reqRef, {
      status: hasModifications ? 'modificada' : 'aprobada',
      reviewedBy: user.uid,
      reviewedAt: serverTimestamp(),
      reviewNotes: modifications?.notes || 'Aprobada',
      productId: productRef.id,
    });

    addAuditInTransaction(transaction, {
      action: 'product_request_approved',
      col: 'product_requests',
      documentId: requestId,
      after: { productId: productRef.id, status: hasModifications ? 'modificada' : 'aprobada' },
      userId: user.uid,
      userName: user.displayName || user.email,
    });
  });
}

/**
 * Admin rejects a product request
 */
export async function rejectProductRequest(requestId, reason, user) {
  await updateDoc(doc(db, 'product_requests', requestId), {
    status: 'rechazada',
    reviewedBy: user.uid,
    reviewedAt: serverTimestamp(),
    reviewNotes: reason || 'Rechazada',
  });
}
