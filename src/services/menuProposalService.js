import { collection, doc, addDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Instructor proposes a new menu for admin validation.
 */
export async function createMenuProposal({ name, servings, ingredients, recipe, notes }, user) {
  if (!name?.trim()) throw new Error('Nombre requerido.');
  return await addDoc(collection(db, 'menu_proposals'), {
    name: name.trim(),
    servings: servings || 1,
    ingredients: ingredients || [],
    recipe: recipe || [],
    notes: notes || '',
    status: 'pendiente',
    proposedBy: user.uid,
    proposedByName: user.displayName || user.email,
    createdAt: serverTimestamp(),
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: '',
  });
}

/** Admin approves a proposal → creates actual menu in menus collection */
export async function approveMenuProposal(proposalId, proposalData, user) {
  // 1. Update proposal status
  await updateDoc(doc(db, 'menu_proposals', proposalId), {
    status: 'aprobada',
    reviewedBy: user.uid,
    reviewedAt: serverTimestamp(),
    reviewNotes: 'Aprobada — menú creado',
  });

  // 2. Create real menu
  const menuRef = await addDoc(collection(db, 'menus'), {
    name: proposalData.name,
    servings: proposalData.servings || 1,
    ingredients: (proposalData.ingredients || []).map((ing) => ({
      productId: ing.productId,
      productName: ing.productName,
      qtyPerServing: ing.qtyPerServing || 0,
      totalQty: ing.totalQty || 0,
    })),
    recipe: proposalData.recipe || [],
    proposalId,
    active: true,
    autoDiscountApplied: false,
    createdAt: serverTimestamp(),
    createdBy: user.uid,
  });

  return menuRef.id;
}

/** Admin rejects */
export async function rejectMenuProposal(proposalId, reason, user) {
  await updateDoc(doc(db, 'menu_proposals', proposalId), {
    status: 'rechazada',
    reviewedBy: user.uid,
    reviewedAt: serverTimestamp(),
    reviewNotes: reason || 'Rechazada',
  });
}
