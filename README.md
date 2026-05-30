# ⚽ Prode Familiar – Mundial 2026

Aplicación de prode para la fase de grupos del Mundial 2026. 12 grupos, 72 partidos, sistema de puntos automático.

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Upstash Redis** (antes Vercel KV) para persistencia
- **CSS puro** — sin librerías de UI
- **Deploy en Vercel** (free tier)

---

## Setup local

### 1. Clonar e instalar

```bash
git clone https://github.com/nicolasiriarte07/prode-familiar
cd prode-familiar
npm install
```

### 2. Configurar variables de entorno

Creá el archivo `.env.local` en la raíz:

```env
KV_REST_API_URL=https://xxxxx.upstash.io
KV_REST_API_TOKEN=tu_token_aqui
```

#### Cómo obtener las credenciales (Upstash Redis)

1. Creá una cuenta en [upstash.com](https://upstash.com)
2. Creá una nueva base de datos Redis (Free Tier ✓)
3. Copiá el **REST URL** y el **REST Token** desde el dashboard
4. Pegálos en `.env.local`

> **Si venías usando Vercel KV:** Vercel KV migró a Upstash Redis. Accedé a tu proyecto en Vercel → Storage → tu base → Connect → copiá las env vars `KV_REST_API_URL` y `KV_REST_API_TOKEN`.

### 3. Correr en desarrollo

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

---

## Deploy en Vercel

### 1. Subir a GitHub

```bash
git add .
git commit -m "Initial commit"
git push
```

### 2. Importar en Vercel

1. Ir a [vercel.com/new](https://vercel.com/new)
2. Importar el repositorio
3. Framework preset: **Next.js** (autodetectado)
4. Agregar las variables de entorno:
   - `KV_REST_API_URL`
   - `KV_REST_API_TOKEN`
5. Click **Deploy**

> Alternativamente: en Vercel → Storage → Connect a tu base de Upstash Redis → las env vars se agregan automáticamente.

---

## Uso

### Admin

- URL: `/`
- Usuario: `admin`
- PIN: `admin1234`

Desde el panel admin podés:
- **Jugadores**: crear jugadores con nombre + PIN, eliminarlos
- **Resultados**: cargar el marcador real de cada partido
- **Posiciones**: ver la tabla actualizada

### Jugadores

- URL: `/`
- Ingresá con el nombre y PIN asignados por el admin

Flujo del jugador:
1. Completar el marcador de los 72 partidos
2. Guardar (parcialmente, sin perder progreso)
3. Cuando estás listo → **Confirmar y bloquear** (irreversible)
4. A partir de ahí tus pronósticos son visibles para todos

### Sistema de puntos

| Resultado | Puntos |
|-----------|--------|
| Marcador exacto (ej: 2-1 = 2-1) | 3 pts |
| Solo el resultado correcto (ej: pronosticaste 2-1 y fue 1-0) | 1 pt |
| Incorrecto | 0 pts |

---

## Estructura del proyecto

```
app/
  page.tsx              # Login
  player/page.tsx       # Vista jugador (pronósticos, tabla general, posiciones)
  admin/page.tsx        # Vista admin (jugadores, resultados, posiciones)
  api/
    auth/route.ts       # Login / logout
    users/route.ts      # CRUD jugadores (admin)
    predictions/route.ts # Guardar/confirmar pronósticos
    results/route.ts    # Cargar resultados (admin)
    standings/route.ts  # Tabla de posiciones
    all-predictions/route.ts # Vista todos los pronósticos
lib/
  kv.ts                 # Cliente Redis + helpers
  matches.ts            # Los 72 partidos hardcodeados
  scoring.ts            # Lógica de puntos
  session.ts            # Manejo de sesión por cookie
```

---

## Datos en Redis

| Key | Contenido |
|-----|-----------|
| `users` | Array de usuarios `{id, name, pin, isAdmin}` |
| `predictions:{userId}` | Objeto `{matchId: {home, away}}` |
| `confirmed:{userId}` | `true` si el jugador confirmó |
| `results` | Objeto `{matchId: {home, away}}` con resultados reales |
