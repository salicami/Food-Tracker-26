import {
  collection, doc, addDoc, updateDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { addAuditInTransaction } from './auditService';
import { runTransaction } from 'firebase/firestore';

export async function saveProduct({ id, name, category, unit, currentStock, minStock, cost, active }, user) {
  if (!name?.trim()) throw new Error('Nombre requerido.');

  const data = {
    name: name.trim(),
    category: category || 'otro',
    unit: unit || 'kg',
    minStock: minStock || 0,
    cost: cost || 0,
    active: active !== false,
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  };

  if (id) {
    // Update existing
    const ref = doc(db, 'products', id);
    await updateDoc(ref, data);
    return id;
  } else {
    // Create new
    const ref = await addDoc(collection(db, 'products'), {
      ...data,
      currentStock: currentStock || 0,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  }
}
