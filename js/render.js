// Plantillas del sitio. Las usan build.mjs (para dejar el HTML ya escrito) y app.js
// (para refrescar la página si data/*.json cambió y nadie corrió el build).
import { disenoHTML } from "./diseno.js";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const DIAS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const moneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const slug = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

const activos = (lista) => (lista || []).filter((x) => x.activo !== false);
const lista = (xs) => new Intl.ListFormat("es", { type: "conjunction" }).format(xs);
const minuscula = (n) => (/^[A-ZÁÉÍÓÚ][a-záéíóúñ]+(\s|$)/.test(n) ? n[0].toLowerCase() + n.slice(1) : n);

/** Huella de los datos: permite saber si el HTML ya escrito está al día. */
export function huella(sitio, productos, diseno) {
  let h = 5381;
  for (const c of JSON.stringify([sitio, productos, diseno || null])) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

export const waBase = (sitio) => `https://wa.me/${String(sitio.negocio.whatsapp).replace(/\D/g, "")}`;

function hora(h) {
  const [hh, mm] = h.split(":").map(Number);
  return `${hh % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""}\u00a0${hh < 12 ? "a.\u00a0m." : "p.\u00a0m."}`;
}

function nombreDias(dias) {
  const i = dias.map((d) => DIAS.indexOf(d)).filter((n) => n >= 0).sort((a, b) => a - b);
  const seguidos = i.length > 2 && i.at(-1) - i[0] === i.length - 1;
  const texto = seguidos ? `${DIAS[i[0]]} a ${DIAS[i.at(-1)].toLowerCase()}` : lista(i.map((n, k) => (k ? DIAS[n].toLowerCase() : DIAS[n])));
  return texto;
}

export const horarios = (sitio) =>
  (sitio.negocio.horario || []).filter((h) => h.dias?.length && h.abre && h.cierra)
    .map((h) => ({ dias: nombreDias(h.dias), horas: `${hora(h.abre)} a ${hora(h.cierra)}`, en: h.dias.map((d) => DIAS_EN[DIAS.indexOf(d)]), abre: h.abre, cierra: h.cierra }));

export function preguntas(sitio) {
  const { pagos, negocio } = sitio;
  const metodos = activos(pagos.metodos);
  const conDescuento = metodos.filter((m) => m.descuento).map((m) => minuscula(m.nombre));
  const hs = horarios(sitio);
  const pago = `Aceptamos ${lista(metodos.map((m) => minuscula(m.nombre)))}.` +
    (pagos.descuentoEfectivo && conDescuento.length ? ` Con ${lista(conDescuento)} tienes ${pagos.descuentoEfectivo}% de descuento.` : "");
  const donde = `Estamos en ${negocio.direccion || negocio.ciudad}.` +
    (hs.length ? ` Horario: ${hs.map((h) => `${h.dias.toLowerCase()}, ${h.horas}`).join("; ")}` : "");
  return [...(sitio.preguntas || []), { pregunta: "¿Qué formas de pago aceptan?", respuesta: pago }, { pregunta: "¿Dónde están y a qué hora abren?", respuesta: donde }];
}

function precio(p, descuento) {
  const v = +p.precioDesde;
  if (!v) return "";
  const efectivo = descuento ? `<span class="ef">${moneda.format(v * (1 - descuento / 100))} en efectivo</span>` : "";
  return `<p class="pz"><span>Desde <b>${moneda.format(v)}</b>${p.unidad ? " " + esc(p.unidad) : ""}</span>${efectivo}</p>`;
}

function tarjeta(p, wa, descuento, carrito) {
  const mensaje = encodeURIComponent(`Hola Colornauta, quiero cotizar: ${p.nombre}.`);
  const cotizar = `href="${wa}?text=${mensaje}" target="_blank" rel="noopener" aria-label="Cotizar ${esc(p.nombre)} por WhatsApp"`;
  const opciones = (p.opciones || []).filter((o) => o.nombre && o.valores).map((o) => ({ n: o.nombre, v: String(o.valores).split(",").map((x) => x.trim()).filter(Boolean) }));
  const datos = carrito
    ? ` data-id="${esc(p.id)}" data-n="${esc(p.nombre)}" data-img="${esc(p.imagen || "")}" data-min="${Math.max(1, +p.cantidadMinima || 1)}" data-u="${esc(p.unidadPedido || "piezas")}"` +
      (+p.precioDesde ? ` data-p="${+p.precioDesde}" data-pu="${esc(p.unidad || "")}"` : "") + (opciones.length ? ` data-o="${esc(JSON.stringify(opciones))}"` : "")
    : "";
  const acciones = carrito
    ? `<div class="ac"><button type="button" class="add" aria-label="Agregar ${esc(p.nombre)} a tu pedido">Agregar</button><a class="q wa" ${cotizar} title="Cotizar solo este por WhatsApp"><svg aria-hidden="true"><use href="#wa"/></svg></a></div>`
    : `<a class="q" ${cotizar}>Cotizar</a>`;
  return `<li class="pr" data-c="${slug(p.categoria)}"${datos}>` +
    (p.imagen ? `<img src="${esc(p.imagen)}" alt="" width="480" height="360" loading="lazy" decoding="async">` : "") +
    `<h3>${esc(p.nombre)}</h3><p class="mu">${esc(p.descripcion)}</p>${precio(p, descuento)}` +
    `<div class="ft">${p.minimo ? `<span class="min">${esc(p.minimo)}</span>` : ""}${acciones}</div></li>`;
}

function pedidoHTML(sitio, metodos, descuento, wa) {
  const ped = sitio.pedidos || {};
  const dias = Math.max(0, Math.min(60, +ped.diasAnticipacion || 0));
  const iva = Math.max(0, Math.min(30, +(sitio.pagos?.iva ?? 16)));
  const radio = (name, v, texto, marcado) => `<label class="op"><input type="radio" name="${name}" value="${esc(v)}"${marcado ? " checked" : ""}><span>${texto}</span></label>`;
  return `<div id="cfg" hidden data-wa="${wa}" data-dias="${dias}" data-desc="${descuento}" data-iva="${iva}" data-con="${esc(JSON.stringify(metodos.filter((m) => m.descuento).map((m) => m.nombre)))}" data-saludo="${esc(ped.saludo || "¡Hola! Quiero hacer este pedido:")}"></div>` +
    `<fieldset class="fd f"><legend>Entrega</legend>` +
    (ped.ofrecerEnvio ? `<div class="ops">${radio("entrega", "Recoger en el local", "Recojo en el local", true)}${radio("entrega", "Envío a domicilio", "Envío a domicilio", false)}</div>` +
      `<div class="fd" id="dir-c" hidden><label for="dir">Dirección de entrega</label><textarea id="dir" name="direccion" rows="2" autocomplete="street-address" aria-describedby="dir-e"></textarea><span class="er" id="dir-e" aria-live="polite"></span></div>`
      : `<input type="hidden" name="entrega" value="Recoger en el local">`) +
    (ped.textoEntrega ? `<p class="mu nota-e">${esc(ped.textoEntrega)}</p>` : "") + `</fieldset>` +
    `<div class="fd f"><label for="pg">¿Cómo vas a pagar? <span class="mu">(opcional)</span></label><select id="pg" name="pago"><option value="">Aún no sé</option>` +
    metodos.map((m) => `<option value="${esc(m.nombre)}">${esc(m.nombre)}</option>`).join("") + `</select></div>` +
    (descuento ? `<label class="sl f"><input type="checkbox" role="switch" id="cef" name="efectivo" value="Sí"><span><b>Pago en efectivo o transferencia</b><small>${descuento}% de descuento</small></span></label>` : "") +
    (ped.pedirFactura ? `<label class="sl f"><input type="checkbox" role="switch" id="cfa" name="factura" value="Sí"><span><b>Necesito factura</b><small>Se suma el ${iva}% de IVA</small></span></label>` : "");
}

/** Devuelve el HTML de cada zona marcada con data-r="…" en index.html. */
export function zonas(sitio, datos) {
  const { negocio, pagos, resenas } = sitio;
  const productos = activos(datos.productos);
  const servicios = activos(sitio.servicios);
  const metodos = activos(pagos.metodos);
  const categorias = (sitio.categorias || []).map((c) => ({ ...c, slug: slug(c.id), n: productos.filter((p) => p.categoria === c.id).length })).filter((c) => c.n);
  const descuento = +pagos.descuentoEfectivo || 0;
  const wa = waBase(sitio);
  const grupo = (titulo, ms) => ms.length
    ? `<div class="pgg"><h4>${titulo}</h4><ul>${ms.map((m) => `<li><b>${esc(m.nombre)}</b>${m.detalle ? `<span class="mu">${esc(m.detalle)}</span>` : ""}</li>`).join("")}</ul></div>` : "";
  const con = descuento ? metodos.filter((m) => m.descuento) : [];
  const sin = metodos.filter((m) => !con.includes(m));
  const opciones = (xs) => xs.map((n) => `<option>${esc(n)}</option>`).join("");
  const hs = horarios(sitio);
  const cal = resenas?.total ? (+resenas.calificacion).toFixed(1) : "";
  const ped = sitio.pedidos || {};
  const carrito = ped.activo !== false;

  return {
    categorias: categorias.map((c) =>
      `<li><a class="cat ${c.slug}" href="?categoria=${c.slug}#productos" data-c="${c.slug}"${/^#[0-9a-f]{3,8}$/i.test(c.color || "") ? ` style="--k:${c.color}"` : ""}><img src="${esc(c.imagen)}" alt="" width="480" height="360" loading="lazy" decoding="async">` +
      `<h3>${esc(c.nombre)}</h3><p>${esc(c.descripcion)}</p><span class="go">Ver ${c.n} ${c.n === 1 ? "producto" : "productos"}</span></a></li>`).join(""),
    servicios: servicios.map((s) => `<li><b>${esc(s.nombre)}</b><span class="mu">${esc(s.descripcion)}${+s.precioDesde ? ` Desde ${moneda.format(+s.precioDesde)}.` : ""}</span></li>`).join(""),
    filtros: `<button type="button" class="ch" data-c="" aria-pressed="true">Todos <span>${productos.length}</span></button>` +
      categorias.map((c) => `<button type="button" class="ch" data-c="${c.slug}" aria-pressed="false">${esc(c.id)} <span>${c.n}</span></button>`).join(""),
    productos: productos.map((p) => tarjeta(p, wa, descuento, carrito)).join(""),
    carrito: carrito ? `<button type="button" class="cb" id="cb" aria-haspopup="dialog" aria-controls="carrito"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><span class="cbt">Mi pedido</span><span class="cbn" id="cbn">0</span></button>` : "",
    pedido: carrito ? pedidoHTML(sitio, metodos, descuento, wa) : "",
    vertodo: `Ver los ${productos.length} productos`,
    pagos: grupo(`Con ${descuento}% de descuento`, con) + grupo(con.length ? "A precio de lista" : "Aceptamos", sin),
    pagotexto: esc(pagos.explicacion),
    prueba: cal ? `<b>${cal} de 5</b> en Google` : "",
    resenas: cal ? `<p class="nota"><b>${cal}</b><span>de 5 en Google, con ${resenas.total} ${resenas.total === 1 ? "reseña" : "reseñas"}</span></p>` +
      (resenas.citas || []).map((c) => `<blockquote>«${esc(c)}»</blockquote>`).join("") : "",
    preguntas: preguntas(sitio).map((q) => `<details><summary>${esc(q.pregunta)}</summary><p>${esc(q.respuesta)}</p></details>`).join(""),
    opciones: `<option value="">Elige uno…</option><optgroup label="Productos">${opciones(productos.map((p) => p.nombre).sort((a, b) => a.localeCompare(b, "es")))}</optgroup>` +
      `<optgroup label="Diseño">${opciones(servicios.map((s) => s.nombre))}<option value="Otro">Otro o no estoy seguro</option></optgroup>`,
    contacto: `<div><dt>WhatsApp</dt><dd><a href="${wa}" target="_blank" rel="noopener">${esc(negocio.whatsappVisible)}</a></dd></div>` +
      `<div><dt>Instagram</dt><dd><a href="https://instagram.com/${esc(negocio.instagram)}" target="_blank" rel="noopener">@${esc(negocio.instagram)}</a></dd></div>` +
      (hs.length ? `<div><dt>Horario</dt><dd>${hs.map((h) => `${h.dias}, ${h.horas}`).join("<br>")}</dd></div>` : "") +
      `<div><dt>Ubicación</dt><dd>${esc(negocio.direccion || negocio.ciudad)}</dd></div>`,
  };
}

/** Dominio público con https y sin diagonal final, o "". */
export const dominioDe = (sitio) => String(sitio.negocio.dominio || "").trim().replace(/^(?!https?:\/\/)(?=.)/, "https://").replace(/\/+$/, "");

/** Etiquetas para buscadores: canonical, Open Graph y datos estructurados. */
export function seo(sitio, datos) {
  const { negocio } = sitio;
  const dominio = dominioDe(sitio);
  const abs = (p) => (dominio ? `${dominio}/${p}` : p);
  const productos = activos(datos.productos);
  const negocioLD = {
    "@type": "LocalBusiness", "@id": abs("#negocio"), name: negocio.nombre, slogan: "Tu estilo, impreso",
    description: "Imprenta y personalización en Guadalajara: playeras con DTF, serigrafía, bordado, sublimado, tarjetas, lonas, stickers, acrílico y souvenirs.",
    telephone: "+" + String(negocio.whatsapp).replace(/\D/g, ""), image: abs("img/og-colornauta.jpg"), ...(dominio && { url: dominio + "/" }),
    address: { "@type": "PostalAddress", ...(negocio.direccion && { streetAddress: negocio.direccion }), addressLocality: "Guadalajara", addressRegion: "Jalisco", addressCountry: "MX" },
    areaServed: "Guadalajara, Jalisco", hasMap: negocio.mapa, sameAs: [`https://instagram.com/${negocio.instagram}`],
    openingHoursSpecification: horarios(sitio).map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.en, opens: h.abre, closes: h.cierra })),
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Productos de impresión", itemListElement: productos.map((p) => ({ "@type": "Offer", ...(+p.precioDesde && { priceSpecification: { "@type": "PriceSpecification", minPrice: +p.precioDesde, priceCurrency: "MXN" } }), itemOffered: { "@type": "Service", name: p.nombre, description: p.descripcion } })) },
  };
  const faqLD = { "@type": "FAQPage", mainEntity: preguntas(sitio).map((q) => ({ "@type": "Question", name: q.pregunta, acceptedAnswer: { "@type": "Answer", text: q.respuesta } })) };
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": [negocioLD, faqLD] }).replace(/</g, "\\u003c");
  const token = String(sitio.analitica?.cloudflare || "").replace(/[^a-f0-9]/gi, "");
  return [
    dominio && `<link rel="canonical" href="${dominio}/">`,
    dominio && `<meta property="og:url" content="${dominio}/">`,
    `<meta property="og:image" content="${abs("img/og-colornauta.jpg")}">`,
    `<script type="application/ld+json">${ld}</script>`,
    token && `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`,
  ].filter(Boolean).join("\n");
}

/** Escribe datos y diseño dentro de index.html. La usan build.mjs y la función de Cloudflare. */
export function componer(html, sitio, datos, diseno) {
  function poner(re, valor, nombre) {
    if (!re.test(html)) throw new Error(`index.html: falta la zona «${nombre}»`);
    html = html.replace(re, (_, a, b) => a + valor + b);
  }
  poner(/(<!--seo-->)[\s\S]*?(<!--\/seo-->)/, `\n${seo(sitio, datos)}\n`, "seo");
  poner(/(<!--diseno-->)[\s\S]*?(<!--\/diseno-->)/, disenoHTML(diseno || {}), "diseno");
  for (const [k, v] of Object.entries(zonas(sitio, datos))) poner(new RegExp(`(data-r="${k}"[^>]*><!--r-->)[\\s\\S]*?(<!--/r-->)`), v, k);
  poner(/(<html[^>]*data-v=")[^"]*(")/, huella(sitio, datos, diseno), "data-v");
  return html.replace(/(data-wa(?: href)?=")https:\/\/wa\.me\/\d+/g, `$1${waBase(sitio)}`).replace(/(data-mapa href=")[^"]*/g, (_, a) => a + esc(sitio.negocio.mapa));
}
