import { zonas, huella, waBase } from "./render.js";
import { disenoCSS, fuentesURL } from "./diseno.js";
import { iniciarCarrito } from "./carrito.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ===== Menú en celular ===== */
const menu = $("#mb"), nav = $("#nv");
function abrirMenu(abierto) {
  nav.classList.toggle("open", abierto);
  menu.setAttribute("aria-expanded", abierto);
}
menu.addEventListener("click", () => abrirMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) abrirMenu(false); });
document.addEventListener("click", (e) => { if (!e.target.closest(".bar")) abrirMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) { abrirMenu(false); menu.focus(); }
});

/* ===== Catálogo: el filtro queda en la dirección (?categoria=papeleria) para poder compartirlo ===== */
const grid = $("#pr"), verTodo = $("#mr");
let categoria = "", todo = false;
function filtrar() {
  const chips = $$("#tb .ch");
  if (!chips.some((b) => b.dataset.c === categoria)) categoria = "";
  chips.forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === categoria));
  grid.classList.toggle("all", todo || !!categoria);
  $$("#pr .pr").forEach((p) => { p.hidden = !!categoria && p.dataset.c !== categoria; });
  verTodo.hidden = todo || !!categoria;
}
function elegir(c, historial = "replaceState") {
  categoria = c;
  todo = false;
  filtrar();
  const u = new URL(location.href);
  if (c) u.searchParams.set("categoria", c); else u.searchParams.delete("categoria");
  u.hash = "productos";
  history[historial](null, "", u);
}
function desdeURL() {
  categoria = new URLSearchParams(location.search).get("categoria") || "";
  filtrar();
}
$("#tb").addEventListener("click", (e) => { const b = e.target.closest(".ch"); if (b) elegir(b.dataset.c); });
$("#sv").addEventListener("click", (e) => {
  const a = e.target.closest(".cat");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  elegir(a.dataset.c, "pushState");
  $("#productos").scrollIntoView();
  $("#productos h2").focus({ preventScroll: true });
});
verTodo.addEventListener("click", () => {
  todo = true;
  filtrar();
  $("#pr .pr:nth-child(9) .q")?.focus({ preventScroll: true });
});
addEventListener("popstate", desdeURL);
desdeURL();

/* ===== Cotización: arma el mensaje y abre WhatsApp ===== */
const form = $("#fm");
const reglas = {
  nombre: [(v) => v.length >= 2, "Escribe tu nombre para saber con quién hablamos."],
  producto: [(v) => v, "Elige qué quieres imprimir. Si no sabes, elige «Otro»."],
  cantidad: [(v) => +v >= 1, "Escribe un número, aunque sea aproximado."],
};
function validar(campo) {
  const [ok, mensaje] = reglas[campo.name];
  const bien = !!ok(campo.value.trim());
  campo.setAttribute("aria-invalid", !bien);
  document.getElementById(campo.id + "-e").textContent = bien ? "" : mensaje;
  return bien;
}
form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") validar(e.target); });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const malos = Object.keys(reglas).map((n) => form.elements[n]).filter((c) => !validar(c));
  if (malos.length) return malos[0].focus();
  const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()]));
  const texto = [
    `Hola Colornauta, soy ${v.nombre}.`,
    `Quiero cotizar: ${v.producto}, ${v.cantidad} piezas aprox.`,
    v.fecha && `Lo necesito para: ${v.fecha}.`,
    v.detalles && `Detalles: ${v.detalles}`,
  ].filter(Boolean).join("\n");
  open(`${form.dataset.wa}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
});

/* ===== Mapa: Google Maps (cerca de 1 MB) solo se carga si lo piden ===== */
$("#mapb").addEventListener("click", () => {
  const f = document.createElement("iframe");
  f.title = "Ubicación de Colornauta en Google Maps";
  f.src = "https://www.google.com/maps?q=Colornauta+Tu+estilo+impreso+Guadalajara&hl=es&output=embed";
  f.allowFullscreen = true;
  $("#mapa").replaceChildren(f);
  f.focus();
});

/* ===== El botón flotante se quita donde ya hay un botón de WhatsApp a la vista ===== */
const flotante = $("#wf"), visibles = new Set();
const io = new IntersectionObserver((xs) => {
  xs.forEach((x) => (x.isIntersecting ? visibles.add(x.target) : visibles.delete(x.target)));
  flotante.classList.toggle("off", visibles.size > 0);
});
$$("#cta, #fm, #contacto").forEach((s) => io.observe(s));

/* ===== Contenido: el admin lo guarda en Cloudflare (/api/contenido); sin servidor, se lee data/*.json ===== */
async function json(u) {
  const r = await fetch(u, { cache: "no-cache" });
  if (!r.ok || !/json/.test(r.headers.get("content-type") || "")) throw new Error(`${u}: ${r.status}`);
  return r.json();
}
async function contenido() {
  try {
    const c = await json("/api/contenido");
    return { sitio: c.sitio, productos: { productos: c.productos }, diseno: c.diseno };
  } catch {
    const [sitio, productos, diseno] = await Promise.all(["data/sitio.json", "data/productos.json", "data/diseno.json"].map(json));
    return { sitio, productos, diseno };
  }
}

/** Vuelve a pintar zonas y diseño si los datos no son los que ya trae el HTML. */
function aplicar({ sitio, productos, diseno }, forzar) {
  if (!forzar && huella(sitio, productos, diseno) === document.documentElement.dataset.v) return;
  document.documentElement.dataset.v = huella(sitio, productos, diseno);
  const z = zonas(sitio, productos);
  $$("[data-r]").forEach((el) => { if (z[el.dataset.r] != null) el.innerHTML = z[el.dataset.r]; });
  $("#cnd").textContent = disenoCSS(diseno || {});
  const url = fuentesURL(diseno || {});
  const antes = $("#cnd").previousElementSibling;
  let link = $("link[data-fuentes]") || (antes?.matches("link[rel=stylesheet]") ? antes : null);
  if (url) {
    if (!link) { link = document.createElement("link"); link.rel = "stylesheet"; $("#cnd").before(link); }
    link.dataset.fuentes = "";
    if (link.href !== url) link.href = url;
  } else link?.remove();
  const wa = waBase(sitio);
  form.dataset.wa = wa;
  $$("a[data-wa]").forEach((a) => { a.href = a.href.replace(/^https:\/\/wa\.me\/\d+/, wa); });
  $$("a[data-mapa]").forEach((a) => { a.href = sitio.negocio.mapa; });
  filtrar();
  iniciarCarrito();
}

iniciarCarrito();
if (new URLSearchParams(location.search).has("vista-previa")) {
  // El admin manda lo que se está editando, sin guardar, para verlo en vivo.
  addEventListener("message", (e) => {
    if (e.origin === location.origin && e.data?.tipo === "cn-vista") aplicar(e.data, true);
  });
  parent.postMessage({ tipo: "cn-lista" }, location.origin);
} else (window.requestIdleCallback || setTimeout)(() => contenido().then((c) => aplicar(c)).catch(console.warn));
