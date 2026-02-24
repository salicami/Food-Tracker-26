import { useState } from 'react';
import { collection, doc, writeBatch, getDocs, query, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import seedData from '../data/seed-data.json';
import PageHeader from '../components/PageHeader';
import { Upload, AlertTriangle, CheckCircle, Package, UtensilsCrossed } from 'lucide-react';

const BATCH_LIMIT = 400; // Firestore max is 500, leave margin

export default function DataImport() {
  const [log, setLog] = useState([]);
  const [importing, setImporting] = useState(false);
  const [done, setDone] = useState(false);

  const addLog = (msg, type = 'info') => {
    setLog((prev) => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);
  };

  const importProducts = async () => {
    addLog('Verificando productos existentes...');
    const existing = await getDocs(query(collection(db, 'products')));
    const existingNames = new Set();
    existing.forEach((d) => existingNames.add(d.data().name));

    const toImport = seedData.products.filter((p) => !existingNames.has(p.name));
    if (toImport.length === 0) {
      addLog('Todos los productos ya existen. Saltando.', 'warn');
      return {};
    }

    addLog(`Importando ${toImport.length} productos nuevos (${existingNames.size} ya existían)...`);
    const productMap = {};
    let batch = writeBatch(db);
    let count = 0;

    // First map existing products
    existing.forEach((d) => {
      productMap[d.data().name] = d.id;
    });

    for (const product of toImport) {
      const ref = doc(collection(db, 'products'));
      batch.set(ref, {
        name: product.name,
        category: product.category,
        unit: product.unit,
        currentStock: product.currentStock,
        minStock: product.minStock,
        cost: product.cost,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
      productMap[product.name] = ref.id;
      count++;

      if (count % BATCH_LIMIT === 0) {
        await batch.commit();
        addLog(`  Lote de ${BATCH_LIMIT} productos guardado...`);
        batch = writeBatch(db);
      }
    }

    if (count % BATCH_LIMIT !== 0) {
      await batch.commit();
    }
    addLog(`✅ ${count} productos importados.`, 'success');
    return productMap;
  };

  const importMenus = async (productMap) => {
    addLog('Verificando menús existentes...');
    const existing = await getDocs(query(collection(db, 'menus')));
    const existingNames = new Set();
    existing.forEach((d) => existingNames.add(d.data().name));

    const toImport = seedData.menus.filter((m) => !existingNames.has(m.name));
    if (toImport.length === 0) {
      addLog('Todos los menús ya existen. Saltando.', 'warn');
      return;
    }

    // Also need existing product map for already-existing products
    if (Object.keys(productMap).length === 0) {
      const allProducts = await getDocs(query(collection(db, 'products')));
      allProducts.forEach((d) => {
        productMap[d.data().name] = d.id;
      });
    }

    addLog(`Importando ${toImport.length} menús nuevos (${existingNames.size} ya existían)...`);
    let batch = writeBatch(db);
    let count = 0;
    let skippedIngredients = 0;

    for (const menu of toImport) {
      const ingredients = menu.ingredients
        .filter((ing) => {
          if (!productMap[ing.product]) {
            skippedIngredients++;
            return false;
          }
          return true;
        })
        .map((ing) => ({
          productId: productMap[ing.product],
          productName: ing.product,
          qtyPerServing: ing.qtyPerServing,
          totalQty: ing.qtyPerServing * menu.servings,
        }));

      const ref = doc(collection(db, 'menus'));
      batch.set(ref, {
        name: menu.name,
        servings: menu.servings,
        date: serverTimestamp(),
        ingredients,
        recipe: menu.recipe || [],
        autoDiscountApplied: false,
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser.uid,
      });
      count++;

      if (count % BATCH_LIMIT === 0) {
        await batch.commit();
        addLog(`  Lote de menús guardado...`);
        batch = writeBatch(db);
      }
    }

    if (count % BATCH_LIMIT !== 0) {
      await batch.commit();
    }

    addLog(`✅ ${count} menús importados.`, 'success');
    if (skippedIngredients > 0) {
      addLog(`⚠ ${skippedIngredients} ingredientes omitidos (producto no encontrado).`, 'warn');
    }
  };

  const handleImport = async () => {
    setImporting(true);
    setLog([]);
    setDone(false);

    try {
      addLog('Iniciando importación de datos...');
      addLog(`Datos a importar: ${seedData.products.length} productos, ${seedData.menus.length} menús`);

      const productMap = await importProducts();
      await importMenus(productMap);

      addLog('🎉 Importación completada exitosamente.', 'success');
      setDone(true);
    } catch (error) {
      addLog(`❌ Error: ${error.message}`, 'error');
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  const logColors = {
    info: 'text-gray-600',
    success: 'text-green-700',
    warn: 'text-amber-600',
    error: 'text-red-600',
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Importar datos" subtitle="Carga masiva de productos y menús desde archivo JSON" />

      {/* Summary of data to import */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center">
            <Package className="text-brand-600" size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{seedData.products.length}</p>
            <p className="text-sm text-gray-500">Productos colombianos</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
            <UtensilsCrossed className="text-amber-600" size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{seedData.menus.length}</p>
            <p className="text-sm text-gray-500">Menús con receta</p>
          </div>
        </div>
      </div>

      {/* Warning */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex gap-3">
        <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={20} />
        <div className="text-sm text-amber-800">
          <p className="font-medium mb-1">Antes de importar:</p>
          <p>La importación es <strong>idempotente</strong>: si un producto o menú ya existe (mismo nombre), se omite. Puede ejecutarla varias veces sin duplicar datos. Los productos se crean con el stock inicial definido en el archivo.</p>
        </div>
      </div>

      {/* Import button */}
      <div className="mb-6">
        <button
          onClick={handleImport}
          disabled={importing || done}
          className="btn-primary"
        >
          {importing ? (
            <><span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" /> Importando...</>
          ) : done ? (
            <><CheckCircle size={18} /> Importación completada</>
          ) : (
            <><Upload size={18} /> Importar {seedData.products.length} productos y {seedData.menus.length} menús</>
          )}
        </button>
      </div>

      {/* Log output */}
      {log.length > 0 && (
        <div className="card bg-gray-50">
          <h3 className="font-semibold text-gray-700 mb-3">Registro de importación</h3>
          <div className="font-mono text-xs space-y-1 max-h-80 overflow-y-auto">
            {log.map((entry, i) => (
              <div key={i} className={`${logColors[entry.type]} flex gap-2`}>
                <span className="text-gray-400 shrink-0">[{entry.time}]</span>
                <span>{entry.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sample preview */}
      <div className="mt-6 card">
        <h3 className="font-semibold text-gray-700 mb-3">Vista previa (primeros 5 menús)</h3>
        <div className="space-y-4">
          {seedData.menus.slice(0, 5).map((menu, i) => (
            <div key={i} className="border-b border-cream-200 pb-3 last:border-0">
              <p className="font-medium text-gray-800">{menu.name}</p>
              <p className="text-xs text-gray-500 mb-1">{menu.servings} porciones · {menu.ingredients.length} ingredientes · {menu.recipe.length} pasos</p>
              <div className="flex flex-wrap gap-1">
                {menu.ingredients.map((ing, j) => (
                  <span key={j} className="text-xs bg-cream-200 text-gray-600 rounded-full px-2 py-0.5">{ing.product}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
