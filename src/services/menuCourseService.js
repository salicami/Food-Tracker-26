import {
  collection, addDoc, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

export async function saveMenu({ name, date, servings, ingredients, recipe }, user) {
  if (!name?.trim()) throw new Error('Nombre requerido.');
  if (!ingredients?.length) throw new Error('Al menos un ingrediente requerido.');

  const ref = await addDoc(collection(db, 'menus'), {
    name: name.trim(),
    date: date ? Timestamp.fromDate(new Date(date)) : serverTimestamp(),
    servings: servings || 1,
    ingredients,
    recipe: recipe || [],
    autoDiscountApplied: false,
    createdAt: serverTimestamp(),
    createdBy: user.uid,
  });

  return ref.id;
}

export async function saveCourse({ name, instructor, startDate, endDate }, user) {
  if (!name?.trim()) throw new Error('Nombre requerido.');

  const ref = await addDoc(collection(db, 'courses'), {
    name: name.trim(),
    instructor: instructor || user.uid,
    startDate: startDate ? Timestamp.fromDate(new Date(startDate)) : serverTimestamp(),
    endDate: endDate ? Timestamp.fromDate(new Date(endDate)) : null,
    active: true,
    allocatedProducts: [],
    createdAt: serverTimestamp(),
  });

  return ref.id;
}
