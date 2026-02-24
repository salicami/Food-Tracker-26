/**
 * Seed script: Datos demo para desarrollo/testing
 * 
 * Uso: GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json node scripts/seed-demo.js
 */

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'food-tracker-sena';

const DEMO_USERS = [
  { email: 'instructor@sena.edu.co', name: 'María García', role: 'instructor' },
  { email: 'aprendiz@sena.edu.co', name: 'Carlos Pérez', role: 'aprendiz' },
  { email: 'proveedor@foodsupply.co', name: 'Alimentos del Valle S.A.', role: 'proveedor' },
];

const DEMO_PRODUCTS = [
  { name: 'Pechuga de pollo', category: 'proteína', unit: 'kg', currentStock: 25, minStock: 10, cost: 15000 },
  { name: 'Carne de res', category: 'proteína', unit: 'kg', currentStock: 15, minStock: 8, cost: 28000 },
  { name: 'Pescado tilapia', category: 'proteína', unit: 'kg', currentStock: 8, minStock: 5, cost: 18000 },
  { name: 'Arroz', category: 'grano', unit: 'kg', currentStock: 50, minStock: 20, cost: 3500 },
  { name: 'Lentejas', category: 'grano', unit: 'kg', currentStock: 12, minStock: 5, cost: 5000 },
  { name: 'Fríjoles rojos', category: 'grano', unit: 'kg', currentStock: 15, minStock: 8, cost: 6000 },
  { name: 'Papa criolla', category: 'vegetal', unit: 'kg', currentStock: 30, minStock: 15, cost: 4000 },
  { name: 'Tomate', category: 'vegetal', unit: 'kg', currentStock: 10, minStock: 5, cost: 3000 },
  { name: 'Cebolla cabezona', category: 'vegetal', unit: 'kg', currentStock: 12, minStock: 5, cost: 2500 },
  { name: 'Zanahoria', category: 'vegetal', unit: 'kg', currentStock: 8, minStock: 4, cost: 2000 },
  { name: 'Plátano maduro', category: 'vegetal', unit: 'kg', currentStock: 20, minStock: 10, cost: 2500 },
  { name: 'Leche entera', category: 'lácteo', unit: 'litro', currentStock: 40, minStock: 20, cost: 3200 },
  { name: 'Queso campesino', category: 'lácteo', unit: 'kg', currentStock: 5, minStock: 3, cost: 14000 },
  { name: 'Aceite vegetal', category: 'otro', unit: 'litro', currentStock: 15, minStock: 5, cost: 8000 },
  { name: 'Sal', category: 'otro', unit: 'kg', currentStock: 10, minStock: 3, cost: 1500 },
  { name: 'Azúcar', category: 'otro', unit: 'kg', currentStock: 8, minStock: 3, cost: 3000 },
  { name: 'Huevos', category: 'proteína', unit: 'unidad', currentStock: 120, minStock: 60, cost: 600 },
  { name: 'Panela', category: 'otro', unit: 'unidad', currentStock: 3, minStock: 5, cost: 4000 },
  { name: 'Cilantro', category: 'vegetal', unit: 'unidad', currentStock: 2, minStock: 5, cost: 1000 },
  { name: 'Aguacate', category: 'vegetal', unit: 'unidad', currentStock: 0, minStock: 10, cost: 3000 },
];

async function seed() {
  initializeApp({ projectId: PROJECT_ID });
  const auth = getAuth();
  const db = getFirestore();

  console.log('\n🌱 Seeding datos demo...\n');

  // --- Users ---
  const userIds = {};
  for (const u of DEMO_USERS) {
    let record;
    try {
      record = await auth.getUserByEmail(u.email);
    } catch {
      record = await auth.createUser({
        email: u.email,
        password: 'Demo2026!',
        displayName: u.name,
      });
    }
    await auth.setCustomUserClaims(record.uid, { role: u.role, dataConsent: true });
    await db.collection('users').doc(record.uid).set({
      email: u.email,
      displayName: u.name,
      role: u.role,
      active: true,
      dataConsent: true,
      dataConsentDate: FieldValue.serverTimestamp(),
      phone: null,
      createdAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    userIds[u.role] = record.uid;
    console.log(`  ✅ ${u.role}: ${u.email} (${record.uid})`);
  }

  // --- Products ---
  const productIds = {};
  for (const p of DEMO_PRODUCTS) {
    const ref = await db.collection('products').add({
      ...p,
      active: true,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: 'seed',
    });
    productIds[p.name] = ref.id;
  }
  console.log(`  ✅ ${DEMO_PRODUCTS.length} productos creados`);

  // --- Sample Course ---
  const courseRef = await db.collection('courses').add({
    name: 'Cocina Colombiana - Ficha 2847395',
    instructor: userIds.instructor || 'seed',
    startDate: Timestamp.fromDate(new Date('2026-02-01')),
    endDate: Timestamp.fromDate(new Date('2026-06-30')),
    active: true,
    allocatedProducts: [
      { productId: productIds['Arroz'], productName: 'Arroz', allocatedQty: 10, usedQty: 3 },
      { productId: productIds['Pechuga de pollo'], productName: 'Pechuga de pollo', allocatedQty: 5, usedQty: 2 },
    ],
    createdAt: FieldValue.serverTimestamp(),
  });
  console.log(`  ✅ Curso demo creado: ${courseRef.id}`);

  // --- Sample Menu ---
  await db.collection('menus').add({
    name: 'Almuerzo ejecutivo — Bandeja Paisa',
    date: Timestamp.fromDate(new Date('2026-02-22')),
    servings: 30,
    ingredients: [
      { productId: productIds['Fríjoles rojos'], productName: 'Fríjoles rojos', qtyPerServing: 0.1, totalQty: 3 },
      { productId: productIds['Arroz'], productName: 'Arroz', qtyPerServing: 0.15, totalQty: 4.5 },
      { productId: productIds['Carne de res'], productName: 'Carne de res', qtyPerServing: 0.12, totalQty: 3.6 },
      { productId: productIds['Plátano maduro'], productName: 'Plátano maduro', qtyPerServing: 0.08, totalQty: 2.4 },
      { productId: productIds['Huevos'], productName: 'Huevos', qtyPerServing: 1, totalQty: 30 },
      { productId: productIds['Aguacate'], productName: 'Aguacate', qtyPerServing: 0.5, totalQty: 15 },
    ],
    autoDiscountApplied: false,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: 'seed',
  });
  console.log('  ✅ Menú demo creado');

  // --- Sample Purchase Order ---
  await db.collection('purchase_orders').add({
    supplierId: userIds.proveedor || 'seed',
    supplierName: 'Alimentos del Valle S.A.',
    status: 'enviada',
    items: [
      { productId: productIds['Pechuga de pollo'], productName: 'Pechuga de pollo', quantity: 20, unitCost: 15000 },
      { productId: productIds['Aguacate'], productName: 'Aguacate', quantity: 30, unitCost: 3000 },
      { productId: productIds['Cilantro'], productName: 'Cilantro', quantity: 10, unitCost: 1000 },
    ],
    totalEstimated: 400000,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: 'seed',
    receivedAt: null,
    receivedBy: null,
  });
  console.log('  ✅ Orden de compra demo creada');

  // --- Sample Movements ---
  const movementsSample = [
    { product: 'Arroz', type: 'entrada', qty: 20, reason: 'Compra directa' },
    { product: 'Pechuga de pollo', type: 'salida', qty: 3, reason: 'Preparación almuerzo' },
    { product: 'Panela', type: 'entrada', qty: 5, reason: 'Donación' },
    { product: 'Leche entera', type: 'salida', qty: 10, reason: 'Clase de repostería' },
    { product: 'Aguacate', type: 'ajuste', qty: 0, reason: 'Inventario físico - agotado' },
  ];

  for (const m of movementsSample) {
    const pid = productIds[m.product];
    if (!pid) continue;
    await db.collection('inventory_movements').add({
      productId: pid,
      productName: m.product,
      type: m.type,
      quantity: m.qty,
      previousStock: 0,
      newStock: m.qty,
      reason: m.reason,
      courseId: null,
      orderId: null,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: 'seed',
    });
  }
  console.log(`  ✅ ${movementsSample.length} movimientos demo creados`);

  // --- Audit log entries ---
  await db.collection('audit_log').add({
    action: 'seed_data',
    collection: 'system',
    documentId: 'seed',
    before: null,
    after: { productsCount: DEMO_PRODUCTS.length, usersCount: DEMO_USERS.length },
    userId: 'seed',
    userName: 'Sistema (seed)',
    timestamp: FieldValue.serverTimestamp(),
  });

  console.log('\n🎉 Seed completo.\n');
  console.log('Credenciales demo:');
  console.log('  instructor@sena.edu.co / Demo2026!');
  console.log('  aprendiz@sena.edu.co / Demo2026!');
  console.log('  proveedor@foodsupply.co / Demo2026!\n');

  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
