/**
 * Seed script: Crear primer usuario admin
 * 
 * Uso:
 *   1. Configurar GOOGLE_APPLICATION_CREDENTIALS con service account key
 *   2. node scripts/seed-admin.js
 * 
 * O desde Firebase Functions Shell:
 *   firebase functions:shell
 *   > onUserCreate({ data: { email: 'admin@sena.edu.co', displayName: 'Admin SENA', role: 'admin' } })
 */

const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

// Config
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@sena.edu.co';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'FoodTracker2026!';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Administrador SENA';
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'food-tracker-sena';

async function seedAdmin() {
  // Initialize with default credentials or service account
  try {
    initializeApp({ projectId: PROJECT_ID });
  } catch (e) {
    if (!e.message.includes('already exists')) throw e;
  }

  const auth = getAuth();
  const db = getFirestore();

  console.log(`\n🌱 Creando usuario admin: ${ADMIN_EMAIL}\n`);

  // Check if user exists
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(ADMIN_EMAIL);
    console.log(`⚠️  Usuario ya existe: ${userRecord.uid}`);
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      userRecord = await auth.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        displayName: ADMIN_NAME,
        emailVerified: true,
      });
      console.log(`✅ Usuario creado: ${userRecord.uid}`);
    } else {
      throw e;
    }
  }

  // Set custom claims
  await auth.setCustomUserClaims(userRecord.uid, {
    role: 'admin',
    dataConsent: true,
  });
  console.log('✅ Custom claims asignados: role=admin');

  // Create/update Firestore document
  await db.collection('users').doc(userRecord.uid).set({
    email: ADMIN_EMAIL,
    displayName: ADMIN_NAME,
    role: 'admin',
    active: true,
    dataConsent: true,
    dataConsentDate: FieldValue.serverTimestamp(),
    phone: null,
    createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log('✅ Documento Firestore creado/actualizado');

  console.log(`\n🎉 Admin seed completado`);
  console.log(`   Email: ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log(`   UID: ${userRecord.uid}`);
  console.log(`\n⚠️  Cambie la contraseña después del primer login.\n`);

  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
