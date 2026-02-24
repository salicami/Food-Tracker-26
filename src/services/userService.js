import { initializeApp } from 'firebase/app';
import {
  getAuth, createUserWithEmailAndPassword, signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc, setDoc, updateDoc, getDoc, serverTimestamp,
  collection, addDoc,
} from 'firebase/firestore';
import { db, auth } from '../firebase';

// Secondary app for creating users without logging out the admin
let secondaryApp = null;
function getSecondaryAuth() {
  if (!secondaryApp) {
    const config = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    };
    secondaryApp = initializeApp(config, 'secondary');
  }
  return getAuth(secondaryApp);
}

/**
 * Admin creates a new user (Auth + Firestore doc)
 * Uses secondary Firebase app so admin stays logged in.
 */
export async function createUser({ email, displayName, role = 'aprendiz', password }) {
  if (!email) throw new Error('Email requerido.');
  if (!['admin', 'instructor', 'aprendiz', 'proveedor'].includes(role)) {
    throw new Error('Rol inválido.');
  }

  const tempPassword = password || 'TempPass123!';
  const secondaryAuth = getSecondaryAuth();

  // Create auth user via secondary app
  const credential = await createUserWithEmailAndPassword(secondaryAuth, email, tempPassword);
  const newUid = credential.user.uid;

  // Update display name
  if (displayName) {
    await updateProfile(credential.user, { displayName });
  }

  // Sign out of secondary app immediately
  await signOut(secondaryAuth);

  // Create Firestore user document (admin is still logged in on primary app)
  await setDoc(doc(db, 'users', newUid), {
    email,
    displayName: displayName || email.split('@')[0],
    role,
    active: true,
    dataConsent: false,
    dataConsentDate: null,
    phone: null,
    createdAt: serverTimestamp(),
  });

  // Audit
  await addDoc(collection(db, 'audit_log'), {
    action: 'user_created',
    collection: 'users',
    documentId: newUid,
    before: null,
    after: { email, role },
    userId: auth.currentUser.uid,
    userName: auth.currentUser.displayName || auth.currentUser.email,
    timestamp: serverTimestamp(),
  });

  return newUid;
}

/**
 * Change user role (admin updates Firestore doc directly)
 */
export async function setUserRole(uid, newRole) {
  if (!uid || !newRole) throw new Error('UID y rol requeridos.');
  if (!['admin', 'instructor', 'aprendiz', 'proveedor'].includes(newRole)) {
    throw new Error('Rol inválido.');
  }

  const userRef = doc(db, 'users', uid);
  const userDoc = await getDoc(userRef);
  const prevRole = userDoc.exists() ? userDoc.data().role : null;

  await updateDoc(userRef, { role: newRole });

  // Audit
  await addDoc(collection(db, 'audit_log'), {
    action: 'role_change',
    collection: 'users',
    documentId: uid,
    before: { role: prevRole },
    after: { role: newRole },
    userId: auth.currentUser.uid,
    userName: auth.currentUser.displayName || auth.currentUser.email,
    timestamp: serverTimestamp(),
  });
}

/**
 * Get all user data for export (Ley 1581 - right of access)
 */
export async function getUserData(uid) {
  const userDoc = await getDoc(doc(db, 'users', uid));
  if (!userDoc.exists()) throw new Error('Usuario no encontrado.');

  return {
    personalData: userDoc.data(),
    exportDate: new Date().toISOString(),
    system: 'Food Tracker - SENA',
  };
}

/**
 * Anonymize user data (Ley 1581 - right of deletion)
 * Note: can't disable Auth user from client. Account just becomes orphaned.
 */
export async function deleteUserData(uid) {
  await updateDoc(doc(db, 'users', uid), {
    displayName: '[ELIMINADO]',
    email: '[ELIMINADO]',
    phone: null,
    active: false,
    deletedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'audit_log'), {
    action: 'user_data_deletion',
    collection: 'users',
    documentId: uid,
    before: null,
    after: null,
    userId: uid,
    userName: '[ELIMINADO]',
    timestamp: serverTimestamp(),
  });
}
