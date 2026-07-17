# Budgy

App de control de gastos por periodo de pago (semanal/quincenal/mensual, con fechas de pago irregulares): periodos que se dividen en semanas, gastos fijos, deudas, ahorros, multi-moneda (USD/VES), reportes, notificaciones push y modo offline/PWA.

Stack: Quasar (Vue 3) + JavaScript, Supabase (Postgres + Auth + Edge Functions), desplegado en Vercel. Todo en capas gratuitas.

## 1. Configurar Supabase

1. Crea una cuenta en [supabase.com](https://supabase.com) y un nuevo proyecto. Espera a que termine de aprovisionarse.
2. En **Project Settings → API Keys**, copia el **Project URL** y la **Publishable key** (o "anon key" en proyectos más viejos).
3. En **Authentication → Sign In / Providers → Email**, **desactiva "Confirm email"** (el servicio de correo gratuito de Supabase solo permite 2 emails/hora en todo el proyecto, así que con varias personas registrándose se traba).
4. Ve a **SQL Editor → New query**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo.
   ⚠️ **Este archivo borra y recrea todas las tablas de Budgy** (`drop table if exists ... cascade` al inicio). Es seguro mientras solo tengas datos de prueba; si ya tienes datos reales que te importan, no lo corras sin hacer un respaldo antes.

## 2. Configurar el proyecto localmente

```bash
npm install
cp .env.example .env
```

Edita `.env` y coloca:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-publishable-key
VITE_VAPID_PUBLIC_KEY=  # ver sección de notificaciones push abajo
```

```bash
npm run dev       # modo normal (SPA), recarga rápida — el que usas día a día
npm run dev:pwa   # modo PWA local, para probar offline/notificaciones de verdad
```

Nota: si `npm run build` (modo PWA) falla la primera vez con un error de `npm install` dentro de `src-pwa`, corre `cd src-pwa && npm install` manualmente una vez — Quasar instala esa carpeta por separado.

## 3. Notificaciones push (opcional pero ya integrado)

1. Genera un par de llaves VAPID: `npx web-push generate-vapid-keys`.
2. Pega la **publicKey** en `VITE_VAPID_PUBLIC_KEY` de tu `.env` (y en Vercel más adelante).
3. Instala la CLI de Supabase si no la tienes (`npm install -g supabase`), haz login (`supabase login`) y enlaza el proyecto (`supabase link --project-ref tu-project-ref`).
4. Configura los secretos de la función (la **privateKey** nunca va en `.env` ni se sube al repo):
   ```bash
   supabase secrets set VAPID_PUBLIC_KEY=tu-public-key VAPID_PRIVATE_KEY=tu-private-key VAPID_SUBJECT=mailto:tu-correo@ejemplo.com
   ```
5. Despliega la función: `supabase functions deploy check-alerts`.
6. Pruébala a mano antes de depender del cron: `supabase functions invoke check-alerts`.
7. En el **SQL Editor**, pega y corre [`supabase/notifications-cron.sql`](supabase/notifications-cron.sql) (reemplazando `<PROJECT_REF>` y `<SERVICE_ROLE_KEY>` — este último está en Project Settings → API Keys, "service_role", **no** lo publiques en ningún repo).

Sin este paso la app funciona igual, solo que sin avisos push cuando se te acabe el presupuesto de la semana.

## 4. Desplegar en Vercel

1. Sube el proyecto a un repo de GitHub (`git init`, commit, push).
2. En Vercel, importa el repo. Framework Preset: **Other**. Build Command: `npm run build`. Output Directory: **`dist/pwa`** (el build ahora genera la versión PWA, no `dist/spa`).
3. En **Project Settings → Environment Variables**, agrega `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_VAPID_PUBLIC_KEY`.
4. Deploy. `vercel.json` ya hace que las rutas (modo history) funcionen en producción.

## Funcionalidades

- Login/registro con email y contraseña, con bloqueo opcional por PIN de 4 dígitos al abrir la app.
- **Periodos y semanas**: "Cobré hoy" arranca un periodo con un ingreso estimado a repartir en semanas; cada "Cerrar semana" congela lo gastado y reparte lo que queda entre las semanas restantes (si te pasaste o sobró, se ajusta solo; si se acaban las semanas estimadas, el periodo se extiende).
- **Gastos fijos**: plantillas reutilizables que se aplican automáticamente al iniciar cada periodo, descontándose del ingreso antes de repartir en semanas.
- **Deudas**: registro simple (monto + motivo) con pagos parciales e historial.
- **Ahorros**: metas con depósitos y retiros, sin mezclarse con el ingreso del periodo.
- **Multi-moneda**: cualquier monto se puede registrar en USD o en bolívares (con tasa BCV y Binance/paralelo de [dolarapi.com](https://dolarapi.com), guardadas históricamente); todo se consolida en USD para los cálculos.
- **Reportes**: gasto por categoría, comparativa entre periodos, evolución de ahorro/pagos de deuda.
- **Offline**: registrar un gasto sin internet lo deja en cola local y lo sincroniza al volver la conexión. Empezar un periodo o cerrar una semana requiere conexión (son operaciones que dependen del estado del servidor en ese momento).
- **Notificaciones push**: aviso cuando se acaba el presupuesto de la semana (ver sección 3).
- **PWA**: instalable desde el navegador, funciona como app.

## Scripts

```bash
npm run dev       # servidor de desarrollo (SPA, rápido)
npm run dev:pwa   # servidor de desarrollo en modo PWA
npm run build     # build de producción (PWA, dist/pwa) — el que despliega Vercel
npm run lint      # eslint + prettier
```
