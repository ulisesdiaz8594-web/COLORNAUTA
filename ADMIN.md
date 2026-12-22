# Cómo administrar la página de Colornauta

La página no necesita servidor ni base de datos. Todo lo que se edita vive en dos archivos:

| Archivo | Qué guarda |
| --- | --- |
| `data/productos.json` | Productos del catálogo: nombre, categoría, descripción, pedido mínimo, precio desde, foto y si se muestra |
| `data/sitio.json` | WhatsApp, Instagram, mapa, horario, dirección, dominio, reseñas, preguntas frecuentes, formas de pago, descuento en efectivo, categorías y servicios de diseño |

El panel de administración en `/admin/` es [Sveltia CMS](https://github.com/sveltia/sveltia-cms), gratuito. Edita esos archivos con formularios, sin tocar código.

## Probar el panel en tu computadora

1. Levanta el sitio desde la carpeta del proyecto: `python -m http.server 5500`
2. Abre `http://localhost:5500/admin/` en Chrome o Edge.
3. Elige **Trabajar con un repositorio local** y selecciona la carpeta `COLORNAUTA`.
4. Edita y guarda. Los cambios se escriben en `data/*.json` y se ven al recargar `http://localhost:5500`.

## Precios y descuento por pago en efectivo

- En cada producto, **Precio de lista desde** es el precio normal. Si lo dejas vacío, la página no muestra precio y solo ofrece «Cotizar».
- En **Negocio y pagos → Formas de pago → Descuento por pago en efectivo**, pones el porcentaje (hoy 4.18%).
- Cada método marcado **Aplica el descuento en efectivo** (efectivo, transferencia, depósito, CoDi) muestra ese porcentaje como descuento. Cada producto con precio muestra también su precio en efectivo.
- Fórmula: precio en efectivo = precio de lista × (1 − descuento ÷ 100). Con $100 y 4.18%, el efectivo queda en $95.82.
- La página nunca dice que el descuento se debe a comisiones de banco o tarjeta: se presenta solo como descuento por pagar en efectivo. Cobrar un cargo extra por pagar con tarjeta no está permitido; el precio con tarjeta siempre es el de lista.

## Qué hace `build.mjs`

`node build.mjs` escribe el catálogo, los precios y las preguntas dentro de `index.html`, para que Google, ChatGPT y Gemini los lean. También crea `robots.txt`, `llms.txt` y, si ya hay dominio, `sitemap.xml`. No necesita instalar nada más que [Node](https://nodejs.org/).

Al publicar en Cloudflare se corre solo. En tu computadora no es obligatorio: si cambias `data/*.json`, la página lo detecta y muestra lo nuevo.

El diseño está en `index.html`, las plantillas de tarjetas y pagos en `js/render.js`, y los filtros, el menú y el formulario en `js/app.js`.

## Publicar gratis con dominio propio

1. Sube esta carpeta a la rama `main` de `github.com/ulisesdiaz8594-web/COLORNAUTA`.
2. `admin/config.yml` ya apunta a `ulisesdiaz8594-web/COLORNAUTA`. Si cambias de repositorio, actualiza `repo`.
3. En [Cloudflare Pages](https://pages.cloudflare.com/) (gratis): **Create project → Connect to Git**, elige el repositorio, con comando de build `node build.mjs` y carpeta de salida `/`.
4. En **Custom domains**, agrega tu dominio (por ejemplo `colornauta.com.mx`). El dominio es lo único que se paga, una vez al año. Escríbelo también en el panel, en **Negocio y pagos → Dominio de la página**: con eso se crean el `sitemap.xml` y la vista previa al compartir el enlace.
5. Para entrar al panel publicado (`tudominio/admin/`), usa **Iniciar sesión con un token de acceso**. Crea el token en GitHub: Settings → Developer settings → Fine-grained tokens. Dale acceso solo a ese repositorio, con permiso **Contents: Read and write**.
6. Cada vez que guardas en el panel se hace un commit, y Cloudflare publica el cambio en uno o dos minutos.

El token se guarda solo en el navegador donde inicias sesión. Si alguien más va a administrar, que cree su propio token.
