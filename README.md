# CRM — Estudio de diseño de interiores

App de React (Vite + Tailwind) conectada a **Supabase** (base de datos
Postgres gratuita) y lista para desplegar en Netlify. Todos los usuarios que
abran el sitio ven y editan los mismos datos, en tiempo real.

## 1. Requisitos

Instala Node.js (versión 18 o superior) desde https://nodejs.org si no lo
tienes. Trae `npm` incluido.

## 2. Crear la base de datos en Supabase (gratis)

1. Entra a https://supabase.com y crea una cuenta gratuita.
2. Clic en "New project". Ponle un nombre (ej. `crm-estudio-interiores`),
   una contraseña de base de datos (guárdala, no la necesitarás para esta app
   pero es buena práctica) y elige la región más cercana (ej. São Paulo).
   Espera 1-2 minutos a que se cree.
3. En el menú lateral, ve a **SQL Editor** → **New query**.
4. Abre el archivo `supabase-schema.sql` de esta carpeta, copia todo su
   contenido, pégalo en el editor y dale a **Run**. Esto crea las tablas
   `clients`, `projects` y `quote_items`, los permisos y activa el tiempo real.
   - Si quieres partir con datos de ejemplo, quita las marcas `/*` y `*/`
     del bloque final antes de ejecutar (está indicado en el propio archivo).
5. Ve a **Project Settings** (ícono de engranaje) → **API**. Ahí vas a ver:
   - **Project URL** → esta es tu `VITE_SUPABASE_URL`
   - **anon public key** → esta es tu `VITE_SUPABASE_ANON_KEY`
   (Es normal y seguro que esta clave "anon" quede visible en el código del
   navegador — está diseñada para eso. El acceso real a los datos lo controlan
   las políticas de seguridad que ya quedaron creadas en el paso 4.)

## 3. Configurar las variables de entorno localmente

En la carpeta del proyecto, copia el archivo de ejemplo:

```bash
cp .env.example .env
```

Abre `.env` y pega tus valores reales:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
```

## 4. Probarlo en tu computadora

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`. Si todo está bien conectado, verás el CRM
cargar los datos desde Supabase (vacío o con los datos de ejemplo, según lo
que hayas elegido en el paso 2.4).

## 5. Subir el proyecto a GitHub

```bash
git init
git add .
git commit -m "CRM con Supabase"
```

Crea un repositorio en https://github.com/new, luego:

```bash
git remote add origin https://github.com/TU-USUARIO/crm-interiores.git
git branch -M main
git push -u origin main
```

El archivo `.env` **no se sube** (está en `.gitignore`), así que tus claves
no quedan expuestas en el repositorio.

## 6. Desplegar en Netlify

1. Entra a https://app.netlify.com y crea una cuenta gratuita (o inicia sesión).
2. Clic en "Add new site" → "Import an existing project" → GitHub → selecciona
   el repositorio `crm-interiores`. Netlify detecta la configuración de build
   automáticamente gracias a `netlify.toml`.
3. **Antes de desplegar**, ve a "Add environment variables" (o después, en
   "Site settings" → "Environment variables") y agrega las mismas dos
   variables de tu archivo `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Dale a "Deploy site". En un par de minutos tendrás una URL pública tipo
   `https://tu-crm-123abc.netlify.app` — cualquiera que la abra verá y podrá
   editar los mismos datos, actualizados en tiempo real.
5. Opcional: personaliza el nombre del sitio en "Site settings" → "Change
   site name", o conecta un dominio propio en "Domain settings".

Si ya tenías el sitio desplegado desde antes (con localStorage): sube este
código actualizado a tu repositorio, agrega las dos variables de entorno en
Netlify (paso 3) y vuelve a desplegar — Netlify lo hace solo con cada `git push`.

## 7. Sobre la seguridad de los datos

Las políticas de la base de datos (creadas por `supabase-schema.sql`) son
**abiertas**: cualquiera con el link de tu sitio puede ver y editar los datos,
sin necesidad de iniciar sesión. Para el uso interno de un estudio pequeño
esto suele ser suficiente, pero si más adelante quieres pedir una contraseña
o cuenta antes de entrar al CRM, puedo ayudarte a agregar autenticación con
Supabase Auth — solo pídemelo.

## Estructura del proyecto

```
crm-interiores/
├── index.html              # HTML raíz
├── netlify.toml             # configuración de build/deploy para Netlify
├── supabase-schema.sql      # tablas, permisos y datos de ejemplo (opcional)
├── .env.example              # plantilla de variables de entorno
├── package.json
├── src/
│   ├── App.jsx                # toda la lógica y las vistas del CRM
│   ├── main.jsx                # punto de entrada de React
│   ├── supabaseClient.js       # conexión a Supabase
│   ├── db.js                    # funciones de lectura/escritura + tiempo real
│   └── index.css                # estilos base + Tailwind
├── tailwind.config.js
└── postcss.config.js
```
