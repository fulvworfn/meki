# Meki — Web App Full Stack

Implementación funcional de la especificación de Meki: app minimalista y privada para manejar
cravings en el momento y sostener una rutina diaria. Sin cuentas, sin rachas, sin gamificación,
sin IA conversacional, sin comunidad.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite + React Router (sin frameworks de UI de terceros; CSS propio con tokens de diseño) |
| Backend | Node.js + Express |
| Base de datos | SQLite vía el módulo nativo `node:sqlite` (incluido en Node ≥ 22.5, sin dependencias nativas que compilar) |
| Persistencia | 100% local, un solo archivo `backend/meki.sqlite3` |

No hay servicios de terceros, analítica, ni llamadas de red obligatorias: todo corre en tu propia
máquina o servidor.

> **Nota sobre `node:sqlite`:** es una API "experimental" de Node (estable en la práctica desde
> Node 22.5+). Se usó en vez de `better-sqlite3` porque este último requiere compilar un binario
> nativo descargando cabeceras de nodejs.org, lo cual no siempre es posible en entornos con red
> restringida. Si tu entorno de despliegue sí tiene acceso completo a internet y prefieres una
> dependencia más consolidada, puedes cambiar `backend/db.js` para usar `better-sqlite3` con una
> API casi idéntica (`prepare().run/get/all`, `db.transaction()`).

## Estructura del proyecto

```
meki-webapp/
├─ backend/
│  ├─ server.js       # API REST (Express)
│  ├─ db.js           # esquema SQLite + datos por defecto (seed)
│  └─ package.json
└─ frontend/
   ├─ src/
   │  ├─ pages/        # Dashboard, CravingLog, Routine, Recommendations,
   │  │                # Tools, History, MonthlySummary, Settings, Onboarding, PinLock
   │  ├─ components/    # TabBar, BreathingRing
   │  ├─ api.js         # cliente HTTP hacia el backend
   │  ├─ styles.css      # sistema de diseño (colores, tipografía, componentes)
   │  ├─ App.jsx
   │  └─ main.jsx
   ├─ index.html
   └─ package.json
```

## Cómo correrlo en local

**Requisitos:** Node.js 22.5 o superior (por `node:sqlite`).

### 1. Backend

```bash
cd backend
npm install
npm start
# → Meki backend escuchando en http://localhost:4000
```

La primera vez que arranca crea `meki.sqlite3` y siembra automáticamente las recomendaciones,
herramientas, tags y rutina base por defecto (todo editable después desde la app).

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

El frontend usa un proxy configurado en `vite.config.js` para que las llamadas a `/api/*` se
redirijan automáticamente a `http://localhost:4000`. Abre `http://localhost:5173` en el navegador
(o en el modo "vista móvil" de las devtools, ya que el diseño está optimizado mobile-first, máx.
480px de ancho).

### 3. Build de producción del frontend

```bash
cd frontend
npm run build
```

Esto genera `frontend/dist/`, listo para servir como archivos estáticos (Nginx, Vercel, Netlify,
o el propio Express si prefieres un solo proceso).

## Endpoints principales de la API

| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | `/api/cravings` | listar / registrar un craving |
| GET | `/api/cravings/latest` | último registro (para el Dashboard) |
| PATCH | `/api/cravings/:id/use-recommendation` | marcar una recomendación como usada |
| GET/POST/PUT/DELETE | `/api/recommendations` | CRUD de recomendaciones por nivel |
| GET/POST/PUT/DELETE | `/api/routine/blocks`, `/api/routine/activities` | CRUD de la rutina |
| POST | `/api/routine/checkins/toggle` | marcar/desmarcar actividad del día |
| GET/POST/PUT/DELETE | `/api/tools` | CRUD de herramientas/técnicas |
| GET/POST/PUT/DELETE | `/api/emergency-contacts` | contactos de emergencia |
| GET/PUT | `/api/settings` | tema, línea de crisis, flags |
| POST | `/api/settings/pin`, `/pin/verify`, `/pin/disable` | PIN de acceso (hasheado con SHA-256) |
| GET | `/api/summary/monthly?month=YYYY-MM` | estadísticas del mes |
| GET | `/api/export?month=YYYY-MM` | exporta CSV |
| POST | `/api/data/wipe` | elimina cravings y check-ins (irreversible) |

## Qué está implementado

- Dashboard con el anillo de intensidad (elemento visual "de respiración", pulsa suavemente).
- Registro de craving en 3 pasos (intensidad → nota opcional → recomendaciones inmediatas),
  con atajo directo de llamada al contacto de emergencia en nivel Crítico.
- Rutina diaria 100% personalizable (bloques + actividades ilimitadas) con check-in diario.
- Recomendaciones editables por nivel (agregar/editar/eliminar), con las 25 precargadas de la spec.
- Herramientas con favoritos y temporizador simple para las que tienen duración.
- Historial filtrable por fecha y nivel, con detalle expandible.
- Resumen mensual con navegación entre meses, distribución por nivel y comparación con el mes anterior.
- Ajustes: PIN de acceso, contactos de emergencia, línea de crisis, tema claro/oscuro/automático,
  exportación CSV, borrado total de datos con doble confirmación.
- Onboarding de 4 pasos (bienvenida, privacidad, rutina base, contacto opcional).

## Qué falta para producción real

- **Biometría real** (Face ID / huella): solo es posible en un contexto de app nativa o PWA con
  WebAuthn; el PIN actual es un candado simple por hash, adecuado para una demo pero no equivalente
  a Keychain/Keystore.
- **Multiusuario / autenticación:** la spec original es de un solo usuario por instalación (sin
  cuentas). Si se despliega como servicio para muchas personas, hace falta agregar una capa de
  sesión/usuario para que cada quien tenga su propia base de datos o partición de datos.
- **HTTPS y hardening del backend** si se expone fuera de `localhost` (rate limiting, CORS
  restringido a un origen específico, etc.).
- **Notificaciones locales reales:** en la versión web, los recordatorios de rutina se guardan en
  el modelo de datos (`reminder_enabled`, `reminder_time`) pero no hay un disparador de
  notificaciones push del navegador implementado todavía.
- **PDF de exportación:** hoy solo exporta CSV; el PDF "legible" mencionado en la spec original
  quedaría como mejora futura.

## Filosofía de diseño respetada

Sin rachas ni puntos, sin comunidad, sin contenido educativo, sin IA conversacional, sin
wearables/redes sociales, registro de craving siempre opcional, tono de copy neutro y sin juicio
en toda la interfaz.
