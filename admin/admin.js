// Panel de Colornauta: edita productos, categorías, diseño, negocio, pagos y pedidos.
// Guarda en Cloudflare (functions/api/guardar.js); la página pública lo toma al instante.
import { COLORES, PALETAS, FUENTES, TIPOS, color, tipo, fuentesURL } from "/js/diseno.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const copia = (o) => JSON.parse(JSON.stringify(o));
const slug = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "producto";
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

let C = null;          // contenido en edición: {sitio, productos, diseno, version}
let base = "";         // JSON de lo último guardado, para saber si hay cambios
let vista = "productos";
let editando = null;   // qué se edita en el diálogo: {lista, i}

/* ===== Servidor ===== */
async function api(ruta, opciones = {}) {
  const r = await fetch(ruta, { credentials: "same-origin", ...opciones });
  const datos = (r.headers.get("content-type") || "").includes("json") ? await r.json() : {};
  if (r.status === 401 && ruta !== "/api/login") { entrar(); throw new Error(datos.error || "Tu sesión terminó."); }
  if (!r.ok) { const e = new Error(datos.error || `Error ${r.status}`); e.estado = r.status; throw e; }
  return datos;
}
const post = (ruta, cuerpo, tipoC = "application/json") => api(ruta, { method: "POST", headers: { "Content-Type": tipoC }, body: tipoC === "application/json" ? JSON.stringify(cuerpo) : cuerpo });

/* ===== Avisos ===== */
let msjT;
function aviso(texto, mal) {
  const m = $("#msj");
  m.textContent = texto;
  m.classList.toggle("mal", !!mal);
  m.classList.add("on");
  clearTimeout(msjT);
  msjT = setTimeout(() => m.classList.remove("on"), mal ? 6000 : 3000);
}

/* ===== Entrar ===== */
function entrar() {
  $("#app").hidden = true;
  $("#entrar").hidden = false;
  $("#eu").focus();
}
$("#fe").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = e.target.querySelector("button");
  $("#ee").textContent = "";
  b.disabled = true;
  try {
    await post("/api/login", { usuario: $("#eu").value, contrasena: $("#ep").value });
    $("#ep").value = "";
    await iniciar();
  } catch (err) {
    $("#ee").textContent = err.message;
    $("#ep").select();
  } finally { b.disabled = false; }
});

async function iniciar() {
  const d = await api("/api/contenido");
  C = { sitio: d.sitio, productos: d.productos, diseno: d.diseno || {}, version: d.version };
  normalizar();
  base = JSON.stringify(sinVersion());
  $("#entrar").hidden = true;
  $("#app").hidden = false;
  pintarTabs();
  ir(location.hash.slice(1) || vista);
  estado();
}

/** Completa campos que versiones anteriores de los datos no tenían. */
function normalizar() {
  const s = C.sitio;
  s.pedidos ||= { activo: true, saludo: "¡Hola! Quiero hacer este pedido:", diasAnticipacion: 2, ofrecerEnvio: false, textoEntrega: "", pedirFactura: true };
  s.analitica ||= { cloudflare: "" };
  if (s.pagos.iva == null) s.pagos.iva = 16;
  s.servicios ||= []; s.preguntas ||= []; s.categorias ||= [];
  s.resenas ||= { calificacion: 5, total: 0, citas: [] };
  s.negocio.horario ||= [];
  C.diseno.colores ||= {}; C.diseno.tipografias ||= {};
  if (C.diseno.modoOscuro == null) C.diseno.modoOscuro = true;
  for (const p of C.productos) { p.opciones ||= []; if (p.activo == null) p.activo = true; }
}
const sinVersion = () => ({ sitio: C.sitio, productos: C.productos, diseno: C.diseno });

/* ===== Cambios sin guardar ===== */
let prevT;
function cambio() {
  estado();
  clearTimeout(prevT);
  prevT = setTimeout(enviarVista, 120);
}
const sucio = () => !!C && JSON.stringify(sinVersion()) !== base;
function estado() {
  const s = sucio(), e = $("#est");
  e.textContent = s ? "Cambios sin guardar" : "Todo guardado";
  e.classList.toggle("sucio", s);
  $("#gd").disabled = !s;
}
addEventListener("beforeunload", (e) => { if (sucio()) e.preventDefault(); });

async function guardar(forzar) {
  const b = $("#gd");
  b.disabled = true;
  b.textContent = "Guardando…";
  try {
    const r = await post("/api/guardar", { ...sinVersion(), base: C.version, forzar: !!forzar });
    C.version = r.version;
    base = JSON.stringify(sinVersion());
    aviso("¡Listo! Tu página ya muestra los cambios.");
  } catch (err) {
    if (err.estado === 409 && confirm(err.message + "\n\n¿Guardar tus cambios de todos modos?")) return guardar(true);
    aviso(err.message, true);
  } finally {
    b.textContent = "Guardar cambios";
    estado();
  }
}
$("#gd").addEventListener("click", () => guardar());
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (sucio()) guardar(); }
});

/* ===== Leer y escribir por ruta: "sitio.negocio.nombre", "productos.3.precioDesde" ===== */
const leer = (ruta) => ruta.split(".").reduce((o, k) => o?.[k], C);
function escribir(ruta, v) {
  const partes = ruta.split("."), ultima = partes.pop();
  const o = partes.reduce((o, k) => (o[k] ??= {}), C);
  o[ultima] = v;
}
function valorDe(el) {
  if (el.type === "checkbox") return el.checked;
  if (el.dataset.t === "num") return el.value === "" ? null : +el.value;
  if (el.dataset.t === "lista") return el.value.split("\n").map((x) => x.trim()).filter(Boolean);
  return el.value;
}
function alEscribir(e) {
  const el = e.target.closest?.("[data-b]");
  if (!el || el.closest("#entrar")) return;
  if (e.type === "change" && !(el.type === "checkbox" || el.tagName === "SELECT" || el.type === "color")) return;
  escribir(el.dataset.b, valorDe(el));
  cambio();
  if (el.hasAttribute("data-repinta") && !ed.open) repintarPronto();
}
document.addEventListener("input", alEscribir);
document.addEventListener("change", alEscribir);
let repT;
function repintarPronto() {
  clearTimeout(repT);
  repT = setTimeout(() => { const a = document.activeElement; const id = a?.dataset?.b; pintar(); if (id) $(`[data-b="${id}"]`)?.focus(); }, 350);
}

/* ===== Campos ===== */
function campo(ruta, etiqueta, { tipo: t = "text", ayuda = "", ph = "", min, max, step, filas, opciones, mx } = {}) {
  const id = "f-" + ruta.replace(/\./g, "-");
  const v = leer(ruta);
  const extra = `id="${id}" data-b="${ruta}"${ph ? ` placeholder="${esc(ph)}"` : ""}${ayuda ? ` aria-describedby="${id}-a"` : ""}`;
  let control;
  if (t === "check") return `<label class="chk"><input type="checkbox" ${extra}${v ? " checked" : ""}> ${esc(etiqueta)}</label>`;
  if (t === "area") control = `<textarea ${extra} rows="${filas || 3}">${esc(v)}</textarea>`;
  else if (t === "lista") control = `<textarea ${extra} data-t="lista" rows="${filas || 4}">${esc((v || []).join("\n"))}</textarea>`;
  else if (t === "select") control = `<select ${extra}>${opciones.map((o) => `<option${String(v) === String(o) ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (t === "num") control = `<input ${extra} type="number" inputmode="decimal" data-t="num" value="${v ?? ""}"${min != null ? ` min="${min}"` : ""}${max != null ? ` max="${max}"` : ""} step="${step || "any"}">`;
  else control = `<input ${extra} type="${t}" value="${esc(v)}"${mx ? ` maxlength="${mx}"` : ""}>`;
  return `<div class="fd"><label for="${id}">${esc(etiqueta)}</label>${control}${ayuda ? `<small id="${id}-a">${ayuda}</small>` : ""}</div>`;
}

/* ===== Pestañas ===== */
const TABS = [
  ["productos", "🛍️", "Productos"],
  ["categorias", "🗂️", "Categorías"],
  ["servicios", "✏️", "Servicios"],
  ["diseno", "🎨", "Colores"],
  ["tipografia", "🔤", "Tipografías"],
  ["pedidos", "🧺", "Pedidos"],
  ["pagos", "💳", "Pagos"],
  ["negocio", "🏪", "Negocio"],
  ["textos", "💬", "Reseñas y preguntas"],
  ["cuenta", "⚙️", "Cuenta"],
];
function pintarTabs() {
  $("#tabs").innerHTML = TABS.map(([k, i, t]) => `<button class="tab" type="button" data-tab="${k}"><span aria-hidden="true">${i}</span>${t}</button>`).join("");
}
$("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) ir(b.dataset.tab, true); });
function ir(k, foco) {
  if (!TABS.some((t) => t[0] === k)) k = "productos";
  vista = k;
  history.replaceState(null, "", "#" + k);
  $$(".tab").forEach((b) => { if (b.dataset.tab === k) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  pintar();
  if (foco) { $("#vista").focus({ preventScroll: true }); scrollTo(0, 0); }
  if (["diseno", "tipografia"].includes(k) && innerWidth > 1180) abrirVista();
}
function pintar() {
  const y = scrollY;
  $("#vista").innerHTML = VISTAS[vista]();
  if (vista === "tipografia") cargarFuentesMuestra();
  scrollTo(0, y);
}

const cab = (titulo, texto, botones = "") => `<div class="cab"><div><h2>${titulo}</h2>${texto ? `<p class="mu">${texto}</p>` : ""}</div>${botones ? `<div class="tools">${botones}</div>` : ""}</div>`;
const rutaImg = (img) => (!img ? "" : /^(\/|https?:)/.test(img) ? img : "/" + img);

/* ===== Listas que se ordenan: productos, categorías, servicios, etc. ===== */
function fila(lista, i, { img, titulo, sub, punto, activo = true }) {
  const total = leer(lista).length;
  const t = esc(titulo || "(sin nombre)");
  return `<li class="fila${activo === false ? " oculta" : ""}" draggable="true" data-lista="${lista}" data-i="${i}">` +
    `<span class="asa" aria-hidden="true" title="Arrastra para mover">⠿</span><span class="num">${i + 1}</span>` +
    (img !== undefined ? (img ? `<img src="${esc(rutaImg(img))}" alt="" loading="lazy">` : `<span class="sinf"></span>`) : "") +
    (punto ? `<span class="punto" style="background:${esc(punto)}"></span>` : "") +
    `<button type="button" class="inf" data-editar="${lista}" data-i="${i}"><b>${t}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>` +
    `<span class="acc">` +
    (activo !== null ? `<label class="sw" title="Mostrar en la página"><input type="checkbox" data-b="${lista}.${i}.activo" data-repinta${activo ? " checked" : ""} aria-label="${t} visible en la página"><span>${activo ? "Visible" : "Oculto"}</span></label>` : "") +
    `<button type="button" class="ico" data-mover="-1" aria-label="Subir ${t}"${i === 0 ? " disabled" : ""}>↑</button>` +
    `<button type="button" class="ico" data-mover="1" aria-label="Bajar ${t}"${i === total - 1 ? " disabled" : ""}>↓</button>` +
    `<button type="button" class="ico sec" data-editar="${lista}" data-i="${i}" aria-label="Editar ${t}">✎</button>` +
    `<button type="button" class="ico sec" data-duplicar aria-label="Duplicar ${t}">⧉</button>` +
    `<button type="button" class="ico mal" data-borrar aria-label="Borrar ${t}">🗑</button></span></li>`;
}
function mover(lista, de, a) {
  const l = leer(lista);
  if (a < 0 || a >= l.length || de === a) return;
  const [x] = l.splice(de, 1);
  l.splice(a, 0, x);
  cambio();
  pintar();
  const f = $(`.fila[data-lista="${lista}"][data-i="${a}"]`);
  const b = f?.querySelector(`[data-mover="${a > de ? 1 : -1}"]`);
  (b && !b.disabled ? b : f?.querySelector(".inf"))?.focus();
}
$("#vista").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const f = b.closest(".fila");
  if (b.dataset.mover && f) return mover(f.dataset.lista, +f.dataset.i, +f.dataset.i + +b.dataset.mover);
  if (b.dataset.editar) return abrirEditor(b.dataset.editar, +b.dataset.i);
  if (b.hasAttribute("data-borrar") && f) {
    const l = leer(f.dataset.lista), x = l[+f.dataset.i];
    const nombre = x.nombre || x.pregunta || "este elemento";
    if (!confirm(`¿Borrar «${nombre}»?\n\nSi te equivocas, usa «Descartar lo que no he guardado» en Cuenta.`)) return;
    l.splice(+f.dataset.i, 1);
    cambio(); pintar(); aviso(`Borraste ${nombre}`);
    return;
  }
  if (b.hasAttribute("data-duplicar") && f) {
    const l = leer(f.dataset.lista), x = copia(l[+f.dataset.i]);
    if (x.id) x.id = idLibre(x.id);
    if (x.nombre) x.nombre += " (copia)";
    l.splice(+f.dataset.i + 1, 0, x);
    cambio(); pintar();
    $(`.fila[data-lista="${f.dataset.lista}"][data-i="${+f.dataset.i + 1}"] .inf`)?.focus();
    return;
  }
  const acc = b.dataset.accion;
  if (acc && ACCIONES[acc]) ACCIONES[acc](b);
});
// Arrastrar para ordenar (con ratón); con teclado y en celular están las flechas ↑ ↓.
let arrastre = null;
$("#vista").addEventListener("dragstart", (e) => { const f = e.target.closest?.(".fila"); if (!f) return; arrastre = f; f.classList.add("arr"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", f.dataset.i); });
$("#vista").addEventListener("dragover", (e) => { const f = e.target.closest?.(".fila"); if (!arrastre || !f || f.dataset.lista !== arrastre.dataset.lista) return; e.preventDefault(); $$(".sobre").forEach((x) => x.classList.remove("sobre")); f.classList.add("sobre"); });
$("#vista").addEventListener("drop", (e) => { const f = e.target.closest?.(".fila"); if (!arrastre || !f) return; e.preventDefault(); mover(arrastre.dataset.lista, +arrastre.dataset.i, +f.dataset.i); });
$("#vista").addEventListener("dragend", () => { arrastre?.classList.remove("arr"); $$(".sobre").forEach((x) => x.classList.remove("sobre")); arrastre = null; });

function idLibre(id) {
  const usados = new Set(C.productos.map((p) => p.id));
  let n = 2, x = id;
  while (usados.has(x)) x = `${id.replace(/-\d+$/, "")}-${n++}`;
  return x;
}

/* ===== Vistas ===== */
let filtroTexto = "", filtroCat = "";
const PESOS = { 100: "finísima", 200: "muy fina", 300: "fina", 400: "normal", 500: "media", 600: "seminegra", 700: "negrita", 800: "extra negrita", 900: "black" };
const estiloTipo = (x) => `font-family:'${x.fuente}',${x.generica};font-weight:${x.peso};${x.espaciado != null ? `letter-spacing:${x.espaciado / 100}em;` : ""}${x.mayusculas ? "text-transform:uppercase;" : ""}${x.cursiva ? "font-style:italic;" : ""}`;
const VISTAS = {
  productos() {
    const cats = C.sitio.categorias.map((c) => c.nombre);
    const lista = C.productos.map((p, i) => ({ p, i })).filter(({ p }) => (!filtroCat || p.categoria === filtroCat) && (!filtroTexto || `${p.nombre} ${p.descripcion}`.toLowerCase().includes(filtroTexto.toLowerCase())));
    const visibles = C.productos.filter((p) => p.activo !== false).length;
    return cab("Productos", `${C.productos.length} productos, ${visibles} visibles. El orden de esta lista es el orden del catálogo. Toca un producto para editarlo.`, `<button class="btn" type="button" data-accion="nuevoProducto">+ Agregar producto</button>`) +
      `<div class="tools"><input type="search" id="bq" placeholder="Buscar producto…" value="${esc(filtroTexto)}" aria-label="Buscar producto"><select id="bc" aria-label="Filtrar por categoría"><option value="">Todas las categorías</option>${cats.map((c) => `<option${c === filtroCat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>` +
      (lista.length ? `<ul class="lst">${lista.map(({ p, i }) => fila("productos", i, { img: p.imagen || "", titulo: p.nombre, sub: [p.categoria, p.minimo, +p.precioDesde ? `desde $${p.precioDesde}${p.unidad ? " " + p.unidad : ""}` : "precio por cotizar", p.opciones?.length ? `${p.opciones.length} ${p.opciones.length === 1 ? "opción" : "opciones"}` : ""].filter(Boolean).join(" · "), activo: p.activo !== false })).join("")}</ul>` : `<p class="caja mu">No hay productos con ese filtro.</p>`);
  },
  categorias() {
    return cab("Categorías", "Son las tarjetas grandes del inicio y los filtros del catálogo. Si cambias el nombre de una categoría, sus productos se van con ella.", `<button class="btn" type="button" data-accion="nuevaCategoria">+ Agregar categoría</button>`) +
      `<ul class="lst">${C.sitio.categorias.map((c, i) => fila("sitio.categorias", i, { img: c.imagen || "", titulo: c.nombre, sub: `${C.productos.filter((p) => p.categoria === c.nombre).length} productos · ${c.descripcion || ""}`, punto: c.color || undefined, activo: null })).join("")}</ul>`;
  },
  servicios() {
    return cab("Servicios de diseño", "Aparecen en la sección «Diseño» y en la lista del formulario de cotización.", `<button class="btn" type="button" data-accion="nuevoServicio">+ Agregar servicio</button>`) +
      `<ul class="lst">${C.sitio.servicios.map((s, i) => fila("sitio.servicios", i, { titulo: s.nombre, sub: (+s.precioDesde ? `desde $${s.precioDesde} · ` : "") + (s.descripcion || ""), activo: s.activo !== false })).join("")}</ul>`;
  },
  diseno() {
    const pal = Object.entries(PALETAS).map(([n, p]) => `<button type="button" data-accion="paleta" data-p="${esc(n)}"><i>${["papel", "noche", "magenta", "rosa", "cian"].map((k) => `<span style="background:${p[k] || color({}, k)}"></span>`).join("")}</i>${esc(n)}</button>`).join("");
    const grupos = COLORES.map((g, gi) => `<section class="caja pila"><div class="cab"><h3>${esc(g.grupo)}</h3><button class="btn o chico" type="button" data-accion="restaurarGrupo" data-g="${gi}">Volver a los de la marca</button></div>` +
      (g.oscuro ? `<p class="mu">Se usan cuando el celular de quien visita está en modo oscuro.</p><label class="sw"><input type="checkbox" data-b="diseno.modoOscuro" data-repinta${C.diseno.modoOscuro !== false ? " checked" : ""}><span>Usar modo oscuro en celulares que lo tienen activado</span></label>` : "") +
      `<div class="cols">${g.items.map(([k, , , l]) => { const v = color(C.diseno, k); return `<div class="col"><input type="color" value="${v.length === 7 ? v : "#000000"}" data-color="${k}" aria-label="${esc(l)}"><input class="hex" value="${esc(v)}" data-color="${k}" aria-label="${esc(l)}, código de color" maxlength="7" spellcheck="false"><label>${esc(l)}</label></div>`; }).join("")}</div></section>`).join("");
    return cab("Colores", "Cambia cualquier color de la página. En la vista previa ves cómo queda antes de guardar.", `<button class="btn o" type="button" data-accion="verVista">Vista previa</button>`) +
      `<section class="caja pila"><h3>Paletas para empezar</h3><p class="mu">Aplica una y luego ajusta lo que quieras.</p><div class="pal">${pal}</div></section>` +
      `<div class="avisos" id="contraste" aria-live="polite">${avisosContraste()}</div>` + grupos;
  },
  tipografia() {
    const filas = TIPOS.map((t) => {
      const x = tipo(C.diseno, t);
      const pesos = x.catalogo ? x.catalogo.w : [100, 200, 300, 400, 500, 600, 700, 800, 900];
      const muestra = { titular: "Imprimimos tus ideas", logo: "Colornauta", precios: "$1,250", numeros: "1 2 3 · 4.9", minimos: "Mínimo 12 piezas", botones: "Agregar al pedido", menu: "Catálogo · Contacto", preguntas: "¿Hacen envíos?", resenas: "«Quedaron preciosas»" }[t.k] || "Playeras, tazas y lonas";
      return `<div class="tipo"><p class="mue" style="${estiloTipo(x)}"><small>${esc(t.l)}</small>${esc(muestra)}</p><div class="ct">` +
        `<div class="fd"><label for="tf-${t.k}">Tipografía</label><input id="tf-${t.k}" list="fuentes" value="${esc(x.fuente)}" data-tipo="${t.k}" data-p="fuente" spellcheck="false" autocomplete="off"></div>` +
        `<div class="fd"><label for="tw-${t.k}">Grosor</label><select id="tw-${t.k}" data-tipo="${t.k}" data-p="peso">${pesos.map((w) => `<option value="${w}"${w === x.peso ? " selected" : ""}>${w} · ${PESOS[w]}</option>`).join("")}</select></div>` +
        `<div class="fd"><label for="tz-${t.k}">Tamaño</label><div class="rng"><input id="tz-${t.k}" type="range" min="60" max="160" step="5" value="${x.tamano}" data-tipo="${t.k}" data-p="tamano"><output>${x.tamano}%</output></div></div>` +
        `<div class="fd"><label for="te-${t.k}">Espacio entre letras</label><div class="rng"><input id="te-${t.k}" type="range" min="-8" max="30" step="1" value="${x.espaciado ?? 0}" data-tipo="${t.k}" data-p="espaciado"><output>${x.espaciado ?? 0}</output></div></div>` +
        `<label class="chk"><input type="checkbox" data-tipo="${t.k}" data-p="mayusculas"${x.mayusculas ? " checked" : ""}> MAYÚSCULAS</label>` +
        `<label class="chk"><input type="checkbox" data-tipo="${t.k}" data-p="cursiva"${x.cursiva ? " checked" : ""}> Cursiva</label>` +
        `<button class="btn o chico" type="button" data-accion="restaurarTipo" data-k="${t.k}">Original</button></div></div>`;
    }).join("");
    return cab("Tipografías", `Elige la tipografía de cada parte de la página. Hay ${FUENTES.length} en la lista y puedes escribir el nombre exacto de cualquier otra de <a href="https://fonts.google.com" target="_blank" rel="noopener">Google Fonts</a>.`, `<button class="btn o" type="button" data-accion="verVista">Vista previa</button>`) +
      `<datalist id="fuentes">${FUENTES.map((f) => `<option value="${esc(f.n)}">`).join("")}</datalist><div class="tipos">${filas}</div>`;
  },
  pedidos() {
    const p = "sitio.pedidos";
    return cab("Pedidos por WhatsApp", "Tus clientes juntan productos en «Mi pedido» y te llega a WhatsApp un mensaje ordenado con folio, cantidades, opciones, fecha, entrega y forma de pago.") +
      `<section class="caja pila">${campo(p + ".activo", "Mostrar el botón «Agregar» y «Mi pedido» en la página", { tipo: "check" })}` +
      `<div class="g2">${campo(p + ".saludo", "Primera línea del mensaje", { mx: 120 })}${campo(p + ".diasAnticipacion", "Días mínimos de anticipación", { tipo: "num", min: 0, max: 60, step: 1, ayuda: "El calendario no deja elegir fechas antes de esto." })}</div>` +
      `${campo(p + ".textoEntrega", "Texto sobre la entrega", { tipo: "area", filas: 2, ayuda: "Por ejemplo: «Recoge tu pedido en nuestro local» o tus zonas de envío." })}` +
      `${campo(p + ".ofrecerEnvio", "Ofrecer envío a domicilio (pide la dirección)", { tipo: "check" })}${campo(p + ".pedirFactura", "Preguntar si necesita factura", { tipo: "check" })}</section>` +
      `<section class="caja pila"><h3>Así te llega un pedido</h3><p class="ejemplo" id="ejemplo">${esc(ejemploPedido())}</p><p class="mu">Para que un producto pregunte talla, color o acabado, ábrelo en «Productos» y agrega sus opciones.</p></section>`;
  },
  pagos() {
    const p = "sitio.pagos";
    return cab("Formas de pago", "Las formas marcadas con descuento muestran el precio con descuento por pagar en efectivo o transferencia.", `<button class="btn" type="button" data-accion="nuevoPago">+ Agregar forma de pago</button>`) +
      `<section class="caja pila"><div class="g2">${campo(p + ".descuentoEfectivo", "Descuento por pagar en efectivo o transferencia (%)", { tipo: "num", min: 0, max: 50, step: 0.01, ayuda: "En el carrito es un interruptor que tu cliente prende." })}${campo(p + ".iva", "IVA que se suma si piden factura (%)", { tipo: "num", min: 0, max: 30, step: 1, ayuda: "Tus precios son sin IVA; se suma solo cuando piden factura." })}</div>${campo(p + ".explicacion", "Texto que explica el descuento", { tipo: "area", filas: 2, ayuda: "Preséntalo como un beneficio por pagar en efectivo o transferencia." })}</section>` +
      `<ul class="lst">${C.sitio.pagos.metodos.map((m, i) => fila("sitio.pagos.metodos", i, { titulo: m.nombre + (m.descuento ? " · con descuento" : ""), sub: m.detalle, activo: m.activo !== false })).join("")}</ul>`;
  },
  negocio() {
    const n = "sitio.negocio";
    return cab("Datos del negocio", "Salen en la página, en Google y en los mensajes de WhatsApp.") +
      `<section class="caja pila"><div class="g2">${campo(n + ".nombre", "Nombre", { mx: 80 })}${campo(n + ".ciudad", "Ciudad")}` +
      `${campo(n + ".whatsapp", "WhatsApp (con 52, sin espacios)", { tipo: "tel", ph: "523312345678", ayuda: "Aquí llegan pedidos y cotizaciones." })}${campo(n + ".whatsappVisible", "WhatsApp como se lee", { ph: "33 1234 5678" })}` +
      `${campo(n + ".instagram", "Instagram (sin @)")}${campo(n + ".mapa", "Enlace de Google Maps", { tipo: "url" })}</div>${campo(n + ".direccion", "Dirección (calle, número y colonia)", { ayuda: "Ayuda a aparecer en Google Maps. Déjala vacía si no quieres mostrarla." })}</section>` +
      `<section class="caja pila"><div class="cab"><h3>Horario</h3><button class="btn o chico" type="button" data-accion="nuevoHorario">+ Agregar horario</button></div>` +
      C.sitio.negocio.horario.map((h, i) => `<div class="rep"><div class="rh"><b>Horario ${i + 1}</b><button class="ico mal" type="button" data-accion="borrarHorario" data-i="${i}" aria-label="Borrar horario ${i + 1}">🗑</button></div>` +
        `<div class="dias" role="group" aria-label="Días del horario ${i + 1}">${DIAS.map((d) => `<label><input type="checkbox" data-dia="${i}" value="${d}"${h.dias.includes(d) ? " checked" : ""}>${d}</label>`).join("")}</div>` +
        `<div class="g2">${campo(`${n}.horario.${i}.abre`, "Abre", { tipo: "time" })}${campo(`${n}.horario.${i}.cierra`, "Cierra", { tipo: "time" })}</div></div>`).join("") + `</section>` +
      `<section class="caja pila"><h3>Google y estadísticas</h3>${campo(n + ".dominio", "Dirección de la página", { tipo: "url", ph: "https://colornauta.mx", ayuda: "Si compras un dominio propio, escríbelo aquí para que Google lo use." })}` +
      `${campo("sitio.analitica.cloudflare", "Código de Cloudflare Web Analytics", { ayuda: "Lo da Cloudflare al activar Web Analytics. Mide visitas sin cookies." })}</section>`;
  },
  textos() {
    const r = "sitio.resenas";
    return cab("Reseñas y preguntas", "Usa solo reseñas reales, copiadas de Google.") +
      `<section class="caja pila"><h3>Reseñas de Google</h3><div class="g2">${campo(r + ".calificacion", "Calificación (1 a 5)", { tipo: "num", min: 1, max: 5, step: 0.1 })}${campo(r + ".total", "Número de reseñas", { tipo: "num", min: 0, step: 1 })}</div>` +
      `${campo(r + ".citas", "Frases de clientes (una por línea)", { tipo: "lista", filas: 5 })}</section>` +
      `<section class="caja pila"><div class="cab"><h3>Preguntas frecuentes</h3><button class="btn o chico" type="button" data-accion="nuevaPregunta">+ Agregar pregunta</button></div><p class="mu">Las preguntas de pagos y horario se escriben solas con tus datos.</p>` +
      `<ul class="lst">${C.sitio.preguntas.map((q, i) => fila("sitio.preguntas", i, { titulo: q.pregunta, sub: q.respuesta, activo: null })).join("")}</ul></section>`;
  },
  cuenta() {
    return cab("Cuenta y respaldos") +
      `<section class="caja pila"><h3>Deshacer</h3><p class="mu">Vuelve a como estaba la página antes del último «Guardar cambios».</p><div class="tools"><button class="btn o" type="button" data-accion="deshacer">Deshacer el último guardado</button><button class="btn o" type="button" data-accion="descartar">Descartar lo que no he guardado</button></div></section>` +
      `<section class="caja pila"><h3>Respaldo</h3><p class="mu">Descarga una copia de todo (productos, textos y diseño). Si algún día algo sale mal, la cargas aquí y guardas.</p><div class="tools"><button class="btn o" type="button" data-accion="respaldo">Descargar respaldo</button><button class="btn o" type="button" data-accion="cargar">Cargar respaldo</button></div></section>` +
      `<section class="caja pila"><h3>Salir</h3><p class="mu">Tu sesión se cierra sola a las 12 horas.</p><div><button class="btn o" type="button" data-accion="salir">Cerrar sesión</button></div></section>`;
  },
};
$("#vista").addEventListener("input", (e) => {
  if (e.target.id === "bq") { filtroTexto = e.target.value; const p = e.target.selectionStart; pintar(); $("#bq").focus(); $("#bq").setSelectionRange(p, p); }
  if (vista === "pedidos" && $("#ejemplo")) $("#ejemplo").textContent = ejemploPedido();
});
$("#vista").addEventListener("change", (e) => {
  if (e.target.id === "bc") { filtroCat = e.target.value; pintar(); $("#bc").focus(); }
  if (e.target.dataset.dia != null) {
    const h = C.sitio.negocio.horario[+e.target.dataset.dia];
    h.dias = DIAS.filter((d) => (d === e.target.value ? e.target.checked : h.dias.includes(d)));
    cambio();
  }
  if (vista === "pedidos" && $("#ejemplo")) $("#ejemplo").textContent = ejemploPedido();
});

/* ===== Colores ===== */
function ponerColor(k, v) {
  if (v.toLowerCase() === color({}, k).toLowerCase()) delete C.diseno.colores[k];
  else C.diseno.colores[k] = v.toLowerCase();
}
$("#vista").addEventListener("input", (e) => {
  const k = e.target.dataset.color;
  if (!k) return;
  const v = e.target.value.trim();
  if (!/^#[0-9a-f]{6}$/i.test(v)) return;
  ponerColor(k, v);
  $$(`[data-color="${k}"]`).forEach((x) => { if (x !== e.target) x.value = v; });
  $("#contraste").innerHTML = avisosContraste();
  cambio();
});
function luz(hex) {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
function avisosContraste() {
  const c = (k) => color(C.diseno, k);
  const pares = [
    ["tinta", "papel", "El texto sobre el fondo"], ["gris", "hoja", "El texto secundario sobre las tarjetas"], ["botonTexto", "magenta", "El texto de los botones"],
    ["textoMagenta", "papel", "El acento en textos"], ["nocheTexto", "noche", "El texto de las bandas oscuras"], ["nocheGris", "noche2", "El texto secundario de las bandas"],
  ];
  if (C.diseno.modoOscuro !== false) pares.push(["oTinta", "oPapel", "En modo oscuro, el texto sobre el fondo"], ["oGris", "oHoja", "En modo oscuro, el texto secundario"]);
  return pares.map(([a, b, t]) => { const r = contraste(c(a), c(b)); return r < 4.5 ? `<p>⚠️ ${t} se lee con dificultad (contraste ${r.toFixed(1)}, se recomienda 4.5 o más). Prueba un tono más ${luz(c(b)) > 0.4 ? "oscuro" : "claro"} para el texto.</p>` : ""; }).join("");
}

/* ===== Tipografías ===== */
$("#vista").addEventListener("input", (e) => {
  const k = e.target.dataset.tipo;
  if (k && e.target.type !== "checkbox") ponerTipo(k, e.target.dataset.p, e.target.value, e.target);
});
$("#vista").addEventListener("change", (e) => {
  const k = e.target.dataset.tipo;
  if (k) ponerTipo(k, e.target.dataset.p, e.target.type === "checkbox" ? e.target.checked : e.target.value, e.target, true);
});
function ponerTipo(k, p, v, el, final) {
  const t = TIPOS.find((x) => x.k === k);
  const x = (C.diseno.tipografias[k] ||= {});
  if (p === "fuente") { v = String(v).trim(); if (!/^[A-Za-z0-9][A-Za-z0-9 ]{0,39}$/.test(v)) return; }
  if (["peso", "tamano", "espaciado"].includes(p)) v = +v;
  x[p] = v;
  if (el.type === "range") el.nextElementSibling.textContent = p === "tamano" ? v + "%" : v;
  // Quita lo que es igual al original para que el CSS quede limpio.
  if (x.fuente === t.d.fuente) delete x.fuente;
  if (x.peso === t.d.peso) delete x.peso;
  if (x.tamano === 100) delete x.tamano;
  if (!x.espaciado) delete x.espaciado;
  if (!x.mayusculas) delete x.mayusculas;
  if (!x.cursiva) delete x.cursiva;
  if (!Object.keys(x).length) delete C.diseno.tipografias[k];
  cambio();
  // Al cambiar de fuente se rehacen los grosores disponibles.
  if (p === "fuente" && final) { pintar(); $(`#tf-${k}`)?.focus(); return; }
  const m = el.closest(".tipo")?.querySelector(".mue");
  if (m) m.style.cssText = estiloTipo(tipo(C.diseno, t));
  if (p === "fuente" || p === "peso" || p === "cursiva") cargarFuentesMuestra();
}
let fuentesT;
function cargarFuentesMuestra() {
  clearTimeout(fuentesT);
  fuentesT = setTimeout(() => {
    const url = fuentesURL(C.diseno);
    let l = $("link[data-muestra]");
    if (!url) return l?.remove();
    if (!l) { l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.muestra = ""; document.head.append(l); }
    if (l.href !== url) l.href = url;
  }, 300);
}

/* ===== Editor (diálogo) ===== */
const ed = $("#ed");
let categoriaAntes = "";
function abrirEditor(lista, i) {
  editando = { lista, i };
  const r = `${lista}.${i}`, x = leer(r);
  let html = "";
  if (lista === "productos") {
    $("#edt").textContent = x.nombre || "Producto nuevo";
    html = fotoCampo(r + ".imagen", x.imagen) +
      campo(r + ".nombre", "Nombre", { mx: 120 }) +
      `<div class="g2">${campo(r + ".categoria", "Categoría", { tipo: "select", opciones: C.sitio.categorias.map((c) => c.nombre) })}${campo(r + ".activo", "Visible en la página", { tipo: "check" })}</div>` +
      campo(r + ".descripcion", "Descripción", { tipo: "area", filas: 3 }) +
      `<div class="g2">${campo(r + ".minimo", "Pedido mínimo, como se lee", { ph: "Mínimo 12 piezas" })}${campo(r + ".cantidadMinima", "Cantidad mínima (número)", { tipo: "num", min: 1, step: 1, ayuda: "El pedido empieza en esta cantidad." })}` +
      `${campo(r + ".unidadPedido", "Se pide en", { ph: "piezas, m², metros…" })}</div>` +
      `<div class="g2">${campo(r + ".precioDesde", "Precio desde ($)", { tipo: "num", min: 0, ayuda: "Vacío: dice «Precio por cotizar»." })}${campo(r + ".unidad", "Precio por", { ph: "por pieza, por m²…" })}</div>` +
      `<div class="pila"><div class="cab"><div><h3>Opciones para elegir</h3><p class="mu">Talla, color, acabado… Tu cliente las elige en su pedido.</p></div><button class="btn o chico" type="button" data-ed="opcion">+ Agregar opción</button></div>` +
      (x.opciones || []).map((o, j) => `<div class="rep"><div class="rh"><b>Opción ${j + 1}</b><button class="ico mal" type="button" data-ed="borrarOpcion" data-j="${j}" aria-label="Borrar opción ${j + 1}">🗑</button></div><div class="g2">${campo(`${r}.opciones.${j}.nombre`, "Pregunta", { ph: "Talla" })}${campo(`${r}.opciones.${j}.valores`, "Respuestas, separadas por coma", { ph: "CH, M, G, XG" })}</div></div>`).join("") + `</div>` +
      `<p class="mu">Clave del producto: <code>${esc(x.id)}</code></p>`;
  } else if (lista === "sitio.categorias") {
    $("#edt").textContent = x.nombre || "Categoría nueva";
    html = fotoCampo(r + ".imagen", x.imagen) + campo(r + ".nombre", "Nombre", { mx: 60 }) + campo(r + ".descripcion", "Descripción corta", { tipo: "area", filas: 2 }) +
      `<div class="fd"><label for="ccol">Color de la categoría</label><div class="col"><input type="color" id="ccol" value="${esc(x.color || "#ff7ab5")}" data-b="${r}.color"><span class="mu">Se usa en su tarjeta del inicio</span></div></div>`;
  } else if (lista === "sitio.servicios") {
    $("#edt").textContent = x.nombre || "Servicio nuevo";
    html = campo(r + ".nombre", "Nombre", { mx: 80 }) + campo(r + ".descripcion", "Descripción", { tipo: "area", filas: 3 }) +
      `<div class="g2">${campo(r + ".precioDesde", "Precio desde ($)", { tipo: "num", min: 0 })}${campo(r + ".activo", "Visible en la página", { tipo: "check" })}</div>`;
  } else if (lista === "sitio.pagos.metodos") {
    $("#edt").textContent = x.nombre || "Forma de pago";
    html = campo(r + ".nombre", "Nombre", { mx: 60 }) + campo(r + ".detalle", "Detalle", { tipo: "area", filas: 2 }) +
      campo(r + ".descuento", "Aplica el descuento por pagar en efectivo o transferencia", { tipo: "check" }) + campo(r + ".activo", "Visible en la página", { tipo: "check" });
  } else if (lista === "sitio.preguntas") {
    $("#edt").textContent = "Pregunta frecuente";
    html = campo(r + ".pregunta", "Pregunta") + campo(r + ".respuesta", "Respuesta", { tipo: "area", filas: 4 });
  }
  $("#edb").innerHTML = html;
  if (!ed.open) { ed.showModal(); if (lista === "sitio.categorias") categoriaAntes = x.nombre; }
}
function fotoCampo(ruta, img) {
  const src = rutaImg(img);
  return `<div class="fd"><b>Foto</b><div class="foto">${src ? `<img src="${esc(src)}" alt="Foto actual">` : `<span class="sinf"></span>`}<div class="fb"><button class="btn o chico" type="button" data-ed="foto" data-ruta="${ruta}">${src ? "Cambiar foto" : "Subir foto"}</button>${src ? `<button class="btn o chico" type="button" data-ed="quitarFoto" data-ruta="${ruta}">Quitar</button>` : ""}</div></div><small>JPG, PNG o WebP. Se ajusta sola a un tamaño ligero.</small></div>`;
}
ed.addEventListener("click", (e) => {
  if (e.target === ed || e.target.closest("[data-cerrar]")) return ed.close();
  const b = e.target.closest("[data-ed]");
  if (!b) return;
  const x = leer(`${editando.lista}.${editando.i}`);
  if (b.dataset.ed === "opcion") { x.opciones.push({ nombre: "", valores: "" }); cambio(); abrirEditor(editando.lista, editando.i); $$("#edb .rep input").at(-2)?.focus(); }
  if (b.dataset.ed === "borrarOpcion") { x.opciones.splice(+b.dataset.j, 1); cambio(); abrirEditor(editando.lista, editando.i); }
  if (b.dataset.ed === "foto") elegirFoto(b.dataset.ruta);
  if (b.dataset.ed === "quitarFoto") { escribir(b.dataset.ruta, ""); cambio(); abrirEditor(editando.lista, editando.i); }
});
ed.addEventListener("input", (e) => { if (e.target.dataset.b?.endsWith(".nombre") && editando && !e.target.dataset.b.includes("opciones")) $("#edt").textContent = e.target.value || "Sin nombre"; });
ed.addEventListener("close", () => {
  const { lista, i } = editando || {};
  const x = lista && leer(`${lista}.${i}`);
  if (lista === "sitio.categorias" && x && categoriaAntes && x.nombre !== categoriaAntes) {
    C.productos.forEach((p) => { if (p.categoria === categoriaAntes) p.categoria = x.nombre; });
    if (filtroCat === categoriaAntes) filtroCat = x.nombre;
    cambio();
  }
  if (lista === "productos" && x) {
    if (!x.nombre.trim()) x.nombre = "Producto sin nombre";
    if (x.id.startsWith("producto-nuevo")) x.id = idLibre(slug(x.nombre));
    x.opciones = (x.opciones || []).filter((o) => o.nombre.trim() || o.valores.trim());
    cambio();
  }
  pintar();
  $(`.fila[data-lista="${lista}"][data-i="${i}"] .inf`)?.focus();
  editando = null;
});

/* ===== Fotos: se achican en el navegador y se suben a Cloudflare ===== */
let rutaFoto = "";
function elegirFoto(ruta) { rutaFoto = ruta; $("#archivo").accept = "image/*"; $("#archivo").value = ""; $("#archivo").click(); }
$("#archivo").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (rutaFoto === "respaldo") return cargarRespaldo(f);
  if (!f.type.startsWith("image/") || f.type === "image/svg+xml") return aviso("Elige una foto en JPG, PNG o WebP.", true);
  aviso("Subiendo foto…");
  try {
    const blob = await achicar(f, 1200);
    const r = await post("/api/subir", blob, blob.type);
    escribir(rutaFoto, r.url);
    cambio();
    if (editando) abrirEditor(editando.lista, editando.i);
    aviso("Foto lista. Recuerda guardar los cambios.");
  } catch (err) { aviso(err.message || "No se pudo subir la foto.", true); }
});
async function achicar(archivo, lado) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  for (const q of [0.82, 0.7, 0.55]) {
    const b = await new Promise((ok) => cv.toBlob(ok, "image/webp", q));
    if (b && b.type === "image/webp" && b.size < 1_900_000) return b;
  }
  const j = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.75));
  if (!j || j.size > 1_900_000) throw new Error("La foto es demasiado pesada. Prueba con otra.");
  return j;
}

/* ===== Acciones de botones ===== */
const ACCIONES = {
  nuevoProducto() {
    const cat = filtroCat || C.sitio.categorias[0]?.nombre || "";
    C.productos.unshift({ id: idLibre("producto-nuevo"), nombre: "", categoria: cat, descripcion: "", minimo: "", cantidadMinima: 1, unidadPedido: "piezas", precioDesde: null, unidad: "", opciones: [], imagen: "", activo: true });
    filtroTexto = "";
    cambio(); pintar(); abrirEditor("productos", 0);
    $("#f-productos-0-nombre").focus();
  },
  nuevaCategoria() { C.sitio.categorias.push({ id: "", nombre: "Nueva categoría", descripcion: "", imagen: "", color: "#ff7ab5" }); cambio(); pintar(); abrirEditor("sitio.categorias", C.sitio.categorias.length - 1); },
  nuevoServicio() { C.sitio.servicios.push({ nombre: "Nuevo servicio", descripcion: "", precioDesde: null, activo: true }); cambio(); pintar(); abrirEditor("sitio.servicios", C.sitio.servicios.length - 1); },
  nuevoPago() { C.sitio.pagos.metodos.push({ nombre: "Nueva forma de pago", detalle: "", descuento: false, activo: true }); cambio(); pintar(); abrirEditor("sitio.pagos.metodos", C.sitio.pagos.metodos.length - 1); },
  nuevaPregunta() { C.sitio.preguntas.push({ pregunta: "", respuesta: "" }); cambio(); pintar(); abrirEditor("sitio.preguntas", C.sitio.preguntas.length - 1); },
  nuevoHorario() { C.sitio.negocio.horario.push({ dias: [], abre: "09:00", cierra: "18:00" }); cambio(); pintar(); },
  borrarHorario(b) { C.sitio.negocio.horario.splice(+b.dataset.i, 1); cambio(); pintar(); },
  paleta(b) {
    for (const g of COLORES) if (!g.oscuro) for (const [k] of g.items) delete C.diseno.colores[k];
    Object.assign(C.diseno.colores, PALETAS[b.dataset.p]);
    cambio(); pintar(); aviso(`Aplicaste la paleta ${b.dataset.p}`);
  },
  restaurarGrupo(b) { for (const [k] of COLORES[+b.dataset.g].items) delete C.diseno.colores[k]; cambio(); pintar(); },
  restaurarTipo(b) { delete C.diseno.tipografias[b.dataset.k]; cambio(); pintar(); },
  verVista: abrirVista,
  async deshacer() {
    if (!confirm("¿Volver a como estaba la página antes del último guardado?")) return;
    try {
      const r = await post("/api/deshacer", {});
      C = { ...r.contenido }; normalizar(); base = JSON.stringify(sinVersion());
      pintar(); estado(); enviarVista(); aviso("Listo, la página volvió a la versión anterior.");
    } catch (err) { aviso(err.message, true); }
  },
  descartar() {
    if (!sucio()) return aviso("No hay cambios sin guardar.");
    if (!confirm("¿Descartar todo lo que no has guardado?")) return;
    C = { ...JSON.parse(base), version: C.version }; normalizar(); pintar(); estado(); enviarVista();
  },
  respaldo() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sinVersion(), null, 2)], { type: "application/json" }));
    a.download = `colornauta-respaldo-${new Date().toLocaleDateString("en-CA")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  cargar() { rutaFoto = "respaldo"; $("#archivo").accept = "application/json,.json"; $("#archivo").value = ""; $("#archivo").click(); },
  async salir() {
    if (sucio() && !confirm("Tienes cambios sin guardar. ¿Salir de todos modos?")) return;
    await post("/api/salir", {}).catch(() => {});
    base = JSON.stringify(sinVersion());
    entrar();
  },
};
async function cargarRespaldo(f) {
  try {
    const d = JSON.parse(await f.text());
    if (!d.sitio?.negocio || !Array.isArray(d.productos)) throw new Error();
    if (!confirm(`¿Cargar este respaldo con ${d.productos.length} productos? Reemplaza lo que ves ahora; todavía no se guarda.`)) return;
    C = { sitio: d.sitio, productos: d.productos, diseno: d.diseno || {}, version: C.version };
    normalizar(); pintar(); cambio(); aviso("Respaldo cargado. Revisa y guarda los cambios.");
  } catch { aviso("Ese archivo no es un respaldo de Colornauta.", true); }
}

/* ===== Ejemplo del mensaje de pedido ===== */
function ejemploPedido() {
  const p = C.sitio.pedidos, pagos = C.sitio.pagos.metodos.filter((m) => m.activo !== false);
  const prod = C.productos.find((x) => x.activo !== false) || { nombre: "Playeras", cantidadMinima: 12, unidadPedido: "piezas" };
  return [p.saludo, "*Folio:* CN-0109-A7K2", "", `*1. ${prod.nombre}* × ${prod.cantidadMinima || 1} ${prod.unidadPedido || "piezas"}`, "   Detalles: Logo al frente, playeras negras", "",
    "*Nombre:* Ana", "*Para cuándo:* viernes, 9 de enero", `*Entrega:* ${p.ofrecerEnvio ? "Envío a domicilio: Av. Ejemplo 123, Col. Centro" : "Recojo en el local"}`,
    pagos[0] ? `*Pago:* ${pagos[0].nombre}` : "", "*Diseño:* Sí, lo mando por aquí", p.pedirFactura ? "*Factura:* Sí, la necesito" : ""].filter((x) => x !== "").join("\n");
}

/* ===== Vista previa en vivo ===== */
const prev = $("#prev"), pif = $("#pif");
let previaLista = false;
function abrirVista() {
  prev.hidden = false;
  prev.classList.add("abierta");
  $("#lay").classList.add("conprev");
  if (!pif.src.includes("vista-previa")) { previaLista = false; pif.src = "/?vista-previa"; }
  else enviarVista();
}
$("#vp").addEventListener("click", abrirVista);
$("#pcerrar").addEventListener("click", () => { prev.hidden = true; prev.classList.remove("abierta"); $("#lay").classList.remove("conprev"); });
$("#pcel").addEventListener("click", (e) => { const on = prev.classList.toggle("cel"); e.currentTarget.setAttribute("aria-pressed", on); });
addEventListener("message", (e) => {
  if (e.origin === location.origin && e.data?.tipo === "cn-lista") { previaLista = true; enviarVista(); }
});
function enviarVista() {
  if (!previaLista || prev.hidden || !C) return;
  pif.contentWindow.postMessage({ tipo: "cn-vista", sitio: copia(C.sitio), productos: { productos: copia(C.productos) }, diseno: copia(C.diseno) }, location.origin);
}

/* ===== Arranque ===== */
api("/api/sesion").then((s) => (s.ok ? iniciar() : entrar())).catch(() => entrar());
