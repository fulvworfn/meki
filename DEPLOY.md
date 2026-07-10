# Desplegar Meki en producción (Render + Vercel)

Esta guía asume que no tienes el proyecto en GitHub todavía. Son ~15 minutos la primera vez.
Crear estos dos servicios nuevos **no afecta ningún otro proyecto** que ya tengas en Render o
Vercel — cada uno vive en su propio dashboard, con su propio repo conectado y sus propias
variables de entorno.

---

## Paso 0 — Subir el código a GitHub

1. Entra a [github.com/new](https://github.com/new) y crea un repositorio nuevo, por ejemplo
   `meki-app` (puede ser privado).
2. En tu computadora, dentro de la carpeta `meki-webapp` que descargaste:

```bash
cd meki-webapp
git init
git add .
git commit -m "Meki: primera versión"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/meki-app.git
git push -u origin main
```

(Si no tienes `git` instalado o nunca usaste GitHub desde la terminal, avísame y te doy la
alternativa de subirlo arrastrando los archivos desde la web de GitHub.)

---

## Paso 1 — Backend en Render

1. Entra a [render.com](https://render.com) → crea cuenta o inicia sesión.
2. **New +** → **Web Service**.
3. Conecta tu cuenta de GitHub y selecciona el repo `meki-app`.
4. Configura así:
   - **Name:** `meki-backend` (o el que prefieras)
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Click **Create Web Service**. Render te dará una URL tipo
   `https://meki-backend-xxxx.onrender.com`.
6. Espera a que el estado diga **Live**, y prueba en el navegador:
   `https://meki-backend-xxxx.onrender.com/api/health` → debería responder
   `{"ok":true,"service":"meki-backend"}`.

> ⚠️ **Importante sobre los datos:** en el plan Free de Render, el disco no es persistente —
> si el servicio se reinicia o se re-despliega, `meki.sqlite3` se resetea y perderás lo que
> hayas registrado durante las pruebas. Para esta ronda de feedback está bien (no necesitas
> conservar los datos), pero si más adelante quieres persistencia real, Render permite agregar
> un "Persistent Disk" en planes pagos, montado por ejemplo en `/data`, y ajustando `DB_PATH`
> en `backend/db.js` para apuntar ahí.

---

## Paso 2 — Frontend en Vercel

1. Entra a [vercel.com](https://vercel.com) → crea cuenta o inicia sesión.
2. **Add New** → **Project** → importa el mismo repo `meki-app`.
3. Configura así:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (Vercel lo detecta solo)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Antes de darle a Deploy, abre **Environment Variables** y agrega:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://meki-backend-xxxx.onrender.com/api` (la URL de Render del Paso 1,
     con `/api` al final)
5. Click **Deploy**. En un par de minutos tendrás una URL tipo
   `https://meki-app-xxxx.vercel.app` — ábrela desde tu celular o compu y ya está probando en vivo.

---

## Paso 3 — Verificación rápida

- Abre la URL de Vercel.
- Deberías ver el onboarding de Meki.
- Completa el onboarding, registra un craving de prueba y confirma que aparece en el Dashboard.
- Si algo no carga, lo más común es: la variable `VITE_API_URL` mal escrita, o que el backend
  de Render "se durmió" (el plan free entra en reposo tras ~15 min sin uso y tarda ~30-50s en
  despertar en la primera visita — es normal, solo espera y refresca).

---

## Cómo seguimos con el feedback

Una vez que la tengas viva, pruébala como usuario real y anótame todo lo que veas raro: textos
que no te convencen, algo que se ve mal en tu pantalla, un flujo que se siente con fricción, un
botón que no responde como esperabas, etc. Con eso vuelvo al código y lo corrijo directamente
(y si quieres, cada corrección se sube a GitHub y Render/Vercel la vuelven a desplegar solos
automáticamente, porque quedan conectados al repo).
