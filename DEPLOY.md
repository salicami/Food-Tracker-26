# Deploy Checklist — Food Tracker (Sin Cloud Functions)

## Pre-deploy en Firebase Console

- [ ] Proyecto creado en console.firebase.google.com
- [ ] **Authentication** → Sign-in method → Email/Password habilitado
- [ ] **Firestore Database** → Crear en modo producción → Región: `us-central1`
- [ ] **Hosting** → Activado (solo clic en Comenzar)
- [ ] Web App registrada → Project Settings → Add App → Web
- [ ] Copiar `firebaseConfig` al archivo `.env`

**NO necesitas:** Plan Blaze, tarjeta de crédito, Cloud Functions, ni Cloud Storage.

## Deploy

```bash
npm install
cp .env.example .env  # editar con credenciales
firebase login
firebase use <project-id>

# 1. Reglas + índices
firebase deploy --only firestore:rules,firestore:indexes

# 2. Frontend
npm run build
firebase deploy --only hosting
```

## Post-deploy

- [ ] Crear usuario admin en Authentication (Console)
- [ ] Crear documento admin en Firestore (Console) — ver README
- [ ] Login en https://tu-proyecto.web.app
- [ ] Verificar modal de consentimiento
- [ ] Crear producto de prueba
- [ ] Registrar movimiento de stock
- [ ] Verificar que proveedor solo ve sus órdenes

## Free tier (plan Spark) — Límites

| Recurso | Límite | Uso estimado (50 usuarios) |
|---|---|---|
| Firestore reads | 50,000/día | ~5,000/día |
| Firestore writes | 20,000/día | ~1,000/día |
| Firestore storage | 1 GB | ~10 MB |
| Auth users | Ilimitado | 50 |
| Hosting storage | 10 GB | ~5 MB |
| Hosting bandwidth | 360 MB/día | ~50 MB/día |

## Nota sobre Security Rules

Las reglas usan `get()` para leer el rol del usuario desde Firestore.
Cada `get()` cuenta como 1 read adicional. En el peor caso son
~2 reads extra por operación. Con 50 usuarios esto no impacta el free tier.
