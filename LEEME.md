# Mi tienda · Guía para ponerla en línea

Tienda en línea instalable en el celular (PWA). Los clientes arman su pedido y lo envían por WhatsApp; tú administras los productos desde un panel con usuario y contraseña.

- **Tienda:** `tutienda.netlify.app`
- **Panel de administración:** `tutienda.netlify.app/admin`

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

## Paso 3 · Publicar en Netlify (3 min)

1. En netlify.com: **Add new project → Import an existing project → GitHub**.
2. Autoriza a Netlify y elige el repositorio `mi-tienda`.
3. Deja **Build command** vacío y en **Publish directory** pon un punto: `.`
4. Presiona **Deploy**. En uno o dos minutos te da una dirección.
5. Para cambiarla: **Project configuration → Change project name**, por ejemplo `tienda-glam`, y queda `tienda-glam.netlify.app`.

Cada vez que cambies un archivo en GitHub, Netlify publica la nueva versión solo.

---

## Paso 4 · Configurar y cargar productos

1. Entra a `tutienda.netlify.app/admin` con tu correo y contraseña.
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
| Que los clientes vean los cambios de diseño | Sube el número en `sw.js` (`tienda-v1` → `tienda-v2`) |

## Límites del plan gratuito
- Supabase: 500 MB de base de datos y 1 GB de fotos (con fotos reducidas caben miles de productos).
- Si el proyecto pasa una semana **sin ninguna visita**, Supabase lo pausa. Se reactiva desde el panel de Supabase con un clic.
- Netlify Free permite uso comercial.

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
netlify.toml        Configuración de Netlify
supabase/setup.sql  Tablas, seguridad y bucket de fotos
```
