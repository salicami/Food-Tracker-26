# Food Tracker — SENA

Sistema de gestión de inventario para restaurante académico del SENA.
**100% gratuito** — sin Cloud Functions, sin plan Blaze.

## Stack

React 18 + Vite + Tailwind CSS + Firebase Spark (Auth + Firestore + Hosting)

## Arquitectura

Toda la lógica de negocio corre en el **cliente** usando Firestore Transactions.
La seguridad se garantiza con **Firestore Rules** que leen el rol desde `users/{uid}.role`.

No requiere Cloud Functions. No requiere facturación.

## Setup rápido

```bash
# 1. Instalar
npm install

# 2. Configurar credenciales
cp .env.example .env
# editar con valores de Firebase Console → Project Settings → Web App

# 3. Conectar Firebase CLI
npm install -g firebase-tools
firebase login
firebase use --add

# 4. Deploy reglas primero
firebase deploy --only firestore:rules,firestore:indexes

# 5. Crear admin (ver sección abajo)

# 6. Deploy frontend
npm run build
firebase deploy --only hosting
```

## Crear primer admin

### Opción A: Manual (recomendado)
1. Firebase Console → **Authentication** → Add User → crear con email/password
2. Firebase Console → **Firestore** → colección `users` → **+ Add document**
   - Document ID: **(pegar el UID del paso 1)**
   - Campos:
     - `email` (string): el correo del paso 1
     - `displayName` (string): "Admin SENA"
     - `role` (string): "admin"
     - `active` (boolean): true
     - `dataConsent` (boolean): true
     - `dataConsentDate` (timestamp): ahora
     - `phone` (null)
     - `createdAt` (timestamp): ahora

### Opción B: Script (requiere service account)
```bash
npm install firebase-admin  # instalar localmente
FIREBASE_PROJECT_ID=food-tracker-sena node scripts/seed-admin.js
```

## Roles
| Rol | Acceso |
|---|---|
| admin | Todo el sistema |
| instructor | Inventario, cursos, menús, órdenes |
| aprendiz | Solo menús (lectura) |
| proveedor | Solo sus órdenes (lectura) |

## Cumplimiento Ley 1581 de 2012
- Consentimiento obligatorio (modal bloqueante)
- Exportación de datos desde perfil
- Anonimización de datos (derecho de supresión)
- Política de tratamiento en /privacy
