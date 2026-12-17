# Mi tienda · Guía para ponerla en línea

Tienda en línea instalable en el celular (PWA). Los clientes arman su pedido y lo envían por WhatsApp; tú administras los productos desde un panel con usuario y contraseña.

- **Tienda:** `mi-tienda.TU-USUARIO.workers.dev`
- **Panel de administración:** `mi-tienda.TU-USUARIO.workers.dev/admin`
- **Hosting:** Cloudflare (gratis, permite uso comercial y no agrega letreros)

Tu proyecto de Supabase ya está conectado en `js/config.js`.

---

## Paso 1 · Preparar Supabase (una sola vez, unos 10 min)

### 1.1 Crear las tablas y la seguridad
1. En Supabase, abre tu proyecto y ve a **SQL Editor** (menú izquierdo) → **New query**.
2. Abre el archivo `supabase/setup.sql`, copia **todo** y pégalo.
3. Presiona **Run**. Debe decir *Success. No rows returned*.

### 1.2 Crear tu usuario de administrador
1. Ve a **Authentication → Users → Add user → Create new user**.
2. Escribe tu correo y una contraseña segura.
3. Activa **Auto Confirm User** y presiona **Create user**.

### 1.3 Darle permiso de administrador a tu usuario
1. Regresa a **SQL Editor → New query** y pega esto, **con tu correo**:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'TU_CORREO@ejemplo.com'
   on conflict do nothing;
   ```
2. Presiona **Run**.

### 1.4 Cerrar los registros públicos (recomendado)
Ve a **Authentication → Sign In / Providers** (o *Settings*) y desactiva **Allow new users to sign up**. Así nadie más puede crear cuentas. Aunque alguien lo hiciera, no podría modificar nada, porque solo los usuarios de la tabla `admins` tienen permiso.

---

## Paso 2 · Subir el código a GitHub (5 min)

1. En github.com presiona **New repository**.
2. Nombre: `mi-tienda`. Puede ser **Private**. Presiona **Create repository**.
3. En la página del repositorio presiona **uploading an existing file**.
4. Arrastra **todo el contenido** de esta carpeta (los archivos y las carpetas `css`, `js`, `icons` y `supabase`) y presiona **Commit changes**.

> Arrastra lo que hay **dentro** de la carpeta `mi-tienda`, no la carpeta misma. `index.html` debe quedar en la raíz del repositorio.

---

## Paso 3 · Publicar en Cloudflare (5 min)

El repositorio ya trae lo que Cloudflare necesita:
- `wrangler.jsonc`: le dice a Cloudflare que publique la carpeta tal cual (no hay que compilar nada).
- `_headers`: hace que el service worker se actualice bien.
- `.assetsignore`: evita que se publiquen archivos internos.

1. Crea tu cuenta gratis en **dash.cloudflare.com**.
2. Menú izquierdo: **Workers & Pages → Create**.
3. Elige **Import a repository → Connect GitHub**, autoriza y selecciona `mi-tienda`.
4. Configura:
   - **Project name:** `mi-tienda` (debe ser igual al `"name"` de `wrangler.jsonc`).
   - **Build command:** vacío.
   - **Deploy command:** deja `npx wrangler deploy`.
5. Presiona **Deploy**. En uno o dos minutos tu tienda queda en `mi-tienda.TU-USUARIO.workers.dev`.

Cada vez que cambies un archivo en GitHub, Cloudflare publica la nueva versión solo. Si un deploy falla, revisa el **Build log** en Cloudflare (Workers & Pages → mi-tienda → Deployments).

> El panel abre en `/admin` sin configurar nada: Cloudflare sirve `admin.html` automáticamente.

---

## Paso 4 · Configurar y cargar productos

1. Entra a `mi-tienda.TU-USUARIO.workers.dev/admin` con tu correo y contraseña.
2. En **Datos de la tienda** pon el nombre, tu WhatsApp (10 dígitos) y tu zona o punto de entrega.
3. Agrega tus productos con fotos, precio, categoría y descripción. Puedes elegir varias fotos a la vez (hasta 8). La marcada como **Principal** es la que aparece en el catálogo; toca ★ en otra para cambiarla. Las fotos se reducen solas para ahorrar espacio.
4. En la tienda, los productos con más de una foto muestran un ícono con el número de fotos. Al tocar la foto se abre la ficha del producto, con la galería y sus miniaturas.
5. Si algo se acaba, edítalo y quita **Disponible**: aparece como *Agotado*.

> **¿Tu tienda ya estaba funcionando antes de que hubiera varias fotos?** Vuelve a correr `supabase/setup.sql` completo en el SQL Editor (paso 1.1). Agrega la columna de varias fotos y conserva las fotos que ya tenías. Se puede correr las veces que quieras.

---

## Paso 5 · Instalarla en el celular

- **Android (Chrome):** abre la tienda y toca **Instalar** en el aviso, o en el menú ⋮ toca **Instalar app**.
- **iPhone (Safari):** toca **Compartir** y luego **Agregar a pantalla de inicio**.

Comparte el enlace con tus clientes por WhatsApp, Instagram o Facebook.

---

## Cambios comunes

| Quiero… | Dónde |
|---|---|
| Cambiar nombre, WhatsApp o zona | Panel → Datos de la tienda |
| Cambiar categorías | `js/common.js` (lista `CATS`) **y** la línea `check (categoria in (...))` en Supabase |
| Cambiar colores | `css/colores.css` (viene explicado y trae combinaciones listas) |
| Cambiar el nombre de la app instalada | `manifest.json` (`name` y `short_name`) |
| Que los clientes vean los cambios de diseño | Sube el número en `sw.js` (por ejemplo `tienda-v2` → `tienda-v3`) |

## Límites del plan gratuito
- Supabase: 500 MB de base de datos y 1 GB de fotos (con fotos reducidas caben miles de productos).
- Si el proyecto pasa una semana **sin ninguna visita**, Supabase lo pausa. Se reactiva desde el panel de Supabase con un clic.
- Cloudflare gratis permite uso comercial, no pone letreros y no cobra por visitas a archivos de la tienda.

## Archivos
```
index.html          Tienda (lo que ven los clientes)
admin.html          Panel con inicio de sesión
css/colores.css     Colores de la tienda (el único archivo que hay que tocar para cambiarlos)
css/styles.css      Diseño
js/config.js        Conexión a Supabase (URL y clave pública)
js/common.js        Categorías y funciones compartidas
js/tienda.js        Catálogo, carrito y pedido por WhatsApp
js/admin.js         Login, productos, fotos y datos de la tienda
manifest.json       Nombre e íconos de la app instalada
sw.js               Hace la app instalable y que abra sin internet
icons/              Íconos de la app
wrangler.jsonc      Configuración de Cloudflare
_headers            Encabezados (service worker y manifest)
.assetsignore       Archivos que Cloudflare no publica
supabase/setup.sql  Tablas, seguridad y bucket de fotos
```
