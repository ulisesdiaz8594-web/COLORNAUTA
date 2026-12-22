# Cómo administrar la página de Colornauta

## El panel

Entra a `/admin/` de la página (por ejemplo `https://colornauta.pages.dev/admin/`) con el usuario **admin** y su contraseña. La contraseña no está en este repositorio: solo se guarda su huella (hash) como secreto en Cloudflare.

Al darle **Guardar cambios**, la página pública se actualiza al instante. No hace falta tocar GitHub ni volver a publicar.

| Pestaña | Qué se edita |
| --- | --- |
| Productos | Agregar, editar, duplicar, borrar, mover (arrastrando o con ↑ ↓) y ocultar. Foto, precio desde, pedido mínimo y opciones para el carrito (talla, color, acabado…) |
| Categorías | Nombre, descripción, foto, color y orden |
| Servicios | Servicios de diseño con precio desde |
| Colores | Todos los colores de la página, paletas de partida, modo oscuro y avisos de contraste. Con vista previa en vivo |
| Tipografías | Tipografía, grosor, tamaño, espaciado, mayúsculas y cursiva de cada parte (titular, títulos, botones, precios…) |
| Pedidos | Carrito, saludo del mensaje, días de anticipación, envío a domicilio y factura |
| Pagos | Formas de pago, descuento por efectivo o transferencia e IVA |
| Negocio | WhatsApp, Instagram, mapa, dirección, horario, dominio y código de Web Analytics |
| Reseñas y preguntas | Reseñas reales de Google y preguntas frecuentes |
| Cuenta | Deshacer el último guardado, descargar o cargar un respaldo y cerrar sesión |

## Carrito y pedidos por WhatsApp

Quien visita la página agrega productos con **Agregar**. En **Mi pedido** elige cantidades y opciones, y escribe su nombre y para cuándo lo necesita, la entrega y la forma de pago. Al enviar, se abre WhatsApp con un mensaje ordenado que trae folio (por ejemplo `CN-1222-A7K2`), productos, total aproximado, fecha, entrega, pago, diseño, factura y notas.

Hay dos interruptores:

- **Pago en efectivo o transferencia**: aplica el descuento (hoy 4.18%).
- **Necesito factura**: suma el IVA (hoy 16%), porque los precios son sin IVA.

Total = subtotal − descuento, y a eso se le suma el IVA. La página nunca dice que el descuento se debe a comisiones de banco o tarjeta: se presenta solo como un beneficio por pagar en efectivo o transferencia.

## Cómo está hecho

- `index.html` es la página y `js/render.js` arma sus partes con los datos. `js/diseno.js` convierte colores y tipografías en CSS. `js/carrito.js` maneja el carrito.
- `data/*.json` son los datos de partida. Mientras la clienta no guarde nada en el panel, se usan esos.
- `functions/` corre en Cloudflare Pages:
  - `api/login`, `api/sesion` y `api/salir` manejan la sesión, que dura 12 horas.
  - `api/guardar` y `api/deshacer` guardan el contenido en Cloudflare KV y conservan la versión anterior.
  - `api/subir` guarda las fotos y `media/[clave]` las sirve.
  - `index.js` escribe en el HTML lo guardado para que Google lo lea.
- `node build.mjs` arma `dist/` y también escribe `sitemap.xml`, `robots.txt` y `llms.txt`.

## Publicar

```
node build.mjs
npx wrangler pages deploy dist --project-name colornauta --branch main
```

Secretos en Cloudflare (Pages → colornauta → Settings → Variables and secrets): `ADMIN_USER`, `ADMIN_HASH` y `SESSION_SECRET`. Para cambiar la contraseña, genera un hash nuevo con el formato `pbkdf2$100000$<sal base64>$<hash base64>` (PBKDF2-SHA256) y reemplaza `ADMIN_HASH`.

Para probar en tu computadora, crea `.dev.vars` con esos tres valores. Ese archivo no se sube. Luego corre `npx wrangler pages dev dist --kv CN`.
