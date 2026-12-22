// Mi pedido: el cliente junta productos, elige cantidades y opciones, y se abre WhatsApp
// con un mensaje ordenado para Colornauta. Se guarda en el navegador para no perderlo.
const $ = (s, r = document) => r.querySelector(s);
const GUARDA = "cn-pedido", DATOS = "cn-pedido-datos";
const moneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

const dlg = $("#carrito"), lista = $("#cil"), form = $("#cfm");
let items = leer(GUARDA, []);
let enviado = false;

const cfg = () => $("#cfg")?.dataset || {};
/** Paso del botón +: en productos que se piden por cientos o miles sube de mínimo en mínimo. */
const paso = (it) => (it.min >= 50 ? it.min : 1);

/** Lee lo que necesita el pedido desde la tarjeta del catálogo (precio y opciones vienen del admin). */
function desdeTarjeta(li) {
  const d = li.dataset;
  let opciones = [];
  try { opciones = JSON.parse(d.o || "[]"); } catch {}
  return { id: d.id, nombre: d.n, img: d.img, min: Math.max(1, +d.min || 1), u: d.u || "piezas", p: +d.p || 0, pu: d.pu || "", opciones };
}

/** Pone al día precios, nombres y opciones con lo que hay hoy en el catálogo; quita lo que ya no existe. */
function sincronizar() {
  const vivos = new Map([...document.querySelectorAll("#pr .pr[data-id]")].map((li) => [li.dataset.id, desdeTarjeta(li)]));
  if (!vivos.size) return;
  items = items.filter((it) => vivos.has(it.id)).map((it) => ({ ...it, ...vivos.get(it.id), q: Math.max(vivos.get(it.id).min, +it.q || 1) }));
  guardar(GUARDA, items);
}

function contar(pop) {
  const n = items.length, b = $("#cbn"), boton = $("#cb");
  if (!b) return;
  b.textContent = n;
  b.dataset.n = n;
  boton.setAttribute("aria-label", n ? `Ver mi pedido, ${n} ${n === 1 ? "producto" : "productos"}` : "Ver mi pedido");
  if (pop) { boton.classList.remove("pop"); void boton.offsetWidth; boton.classList.add("pop"); }
}

let avisoT;
function avisar(texto) {
  const a = $("#aviso");
  a.firstElementChild.textContent = texto;
  a.classList.add("on");
  clearTimeout(avisoT);
  avisoT = setTimeout(() => a.classList.remove("on"), 4000);
}

function agregar(li, boton) {
  const p = desdeTarjeta(li);
  const igual = items.find((it) => it.id === p.id && !it.nota && !Object.values(it.sel || {}).some(Boolean));
  if (igual) igual.q += paso(igual);
  else items.push({ ...p, k: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: p.min, sel: {}, nota: "" });
  guardar(GUARDA, items);
  contar(true);
  boton.classList.add("ok");
  boton.textContent = "Agregado";
  setTimeout(() => { boton.classList.remove("ok"); boton.textContent = "Agregar"; }, 1600);
  avisar(`${p.nombre} está en tu pedido`);
}

/** Solo se suma si todos los precios son por pieza (o sin unidad): si no, el total engañaría. */
function total() {
  const conPrecio = items.filter((it) => it.p);
  if (!conPrecio.length) return null;
  const porUnidad = conPrecio.every((it) => !it.pu || /^(por |c\/u|cada)?\s*(pieza|unidad|c\/u|m²|m2|metro)/i.test(it.pu.trim()));
  if (!porUnidad || conPrecio.length !== items.length) return { parcial: true };
  return { suma: conPrecio.reduce((s, it) => s + it.p * it.q, 0) };
}

function pintar() {
  const vacio = !items.length;
  $("#cvac").hidden = !vacio;
  form.hidden = vacio || enviado;
  $("#clisto").hidden = !enviado;
  $("#cenv").hidden = vacio || enviado;
  $("#cres").hidden = vacio || enviado;
  lista.innerHTML = items.map((it, i) => {
    const opciones = it.opciones.map((o, j) => `<div class="fd"><label for="o-${it.k}-${j}">${esc(o.n)}</label><select id="o-${it.k}-${j}" data-k="${it.k}" data-op="${esc(o.n)}"><option value="">Elige…</option>${o.v.map((v) => `<option${it.sel?.[o.n] === v ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></div>`).join("");
    const precio = it.p ? `<span class="pzx">Desde ${moneda.format(it.p)}${it.pu ? " " + esc(it.pu) : ""}</span>` : `<span class="pzx">Precio por cotizar</span>`;
    return `<li class="it">${it.img ? `<img src="${esc(it.img)}" alt="" width="64" height="64" loading="lazy">` : `<span class="sinf"></span>`}` +
      `<div><div class="tt"><h3>${esc(it.nombre)}</h3><button type="button" class="x" data-quitar="${it.k}" aria-label="Quitar ${esc(it.nombre)}">${X}</button></div>${precio}</div>` +
      `<div class="full"><div class="qty"><button type="button" data-menos="${it.k}" aria-label="Menos">−</button>` +
      `<input type="number" inputmode="numeric" min="${it.min}" value="${it.q}" data-q="${it.k}" aria-label="Cantidad de ${esc(it.nombre)} (${esc(it.u)})">` +
      `<button type="button" data-mas="${it.k}" aria-label="Más">+</button><span class="mu">${esc(it.u)}${it.min > 1 ? ` · mínimo ${it.min}` : ""}</span></div>` +
      (opciones ? `<div class="opts">${opciones}</div>` : "") +
      `<div class="fd nt"><label for="n-${it.k}">Detalles de este producto <span class="mu">(opcional)</span></label><input id="n-${it.k}" data-nota="${it.k}" value="${esc(it.nota)}" placeholder="Medidas, colores, tallas, texto…" autocomplete="off"></div></div></li>`;
  }).join("");
  pintarTotal();
}

/** Subtotal, descuento por efectivo o transferencia e IVA si pide factura. */
function cuentas() {
  const t = total();
  if (!t) return null;
  const c = cfg(), ef = !!$("#cef")?.checked, fa = !!$("#cfa")?.checked;
  const desc = ef ? +c.desc || 0 : 0, iva = fa ? +c.iva || 0 : 0;
  if (!t.suma) return { parcial: true, desc, iva };
  const menos = t.suma * desc / 100, base = t.suma - menos, mas = base * iva / 100;
  return { suma: t.suma, desc, menos, iva, mas, final: base + mas };
}
function pintarTotal() {
  const caja = $("#ctot"), k = cuentas();
  caja.hidden = !k || !items.length || enviado;
  if (!k) return;
  const ln = (a, b, cl = "") => `<span class="ln ${cl}"><span>${a}</span><span>${b}</span></span>`;
  if (k.suma) caja.innerHTML = (k.desc || k.iva ? ln("Subtotal", moneda.format(k.suma)) : "") +
    (k.desc ? ln(`Descuento por efectivo o transferencia (${k.desc}%)`, "−" + moneda.format(k.menos), "ef") : "") +
    (k.iva ? ln(`IVA (${k.iva}%)`, "+" + moneda.format(k.mas)) : "") +
    ln("Total aproximado", moneda.format(k.final), "t") +
    `<span class="mu">Es un estimado con precios «desde». Te confirmamos el precio final por WhatsApp.</span>`;
  else caja.innerHTML = `<span class="mu">Algunos productos se cotizan aparte. Te mandamos el precio final por WhatsApp${k.desc ? `, con tu ${k.desc}% de descuento por efectivo o transferencia` : ""}${k.iva ? `${k.desc ? " y" : ","} más ${k.iva}% de IVA por la factura` : ""}.</span>`;
}

const buscar = (k) => items.find((it) => it.k === k);
function cambiarCantidad(it, q) {
  it.q = Math.max(it.min, Math.round(+q || it.min));
  guardar(GUARDA, items);
}

lista.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.quitar) {
    const it = buscar(b.dataset.quitar);
    items = items.filter((x) => x !== it);
    guardar(GUARDA, items);
    contar();
    pintar();
    avisar(`Quitaste ${it.nombre}`);
    (lista.querySelector(".x") || $("#cvac button") || $(".cx")).focus();
    return;
  }
  const it = buscar(b.dataset.mas || b.dataset.menos);
  if (!it) return;
  cambiarCantidad(it, it.q + (b.dataset.mas ? paso(it) : -paso(it)));
  lista.querySelector(`[data-q="${it.k}"]`).value = it.q;
  pintar();
  lista.querySelector(`[data-${b.dataset.mas ? "mas" : "menos"}="${it.k}"]`).focus();
});
lista.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.q) { cambiarCantidad(buscar(el.dataset.q), el.value); el.value = buscar(el.dataset.q).q; pintar(); lista.querySelector(`[data-q="${el.dataset.q}"]`).focus(); }
  if (el.dataset.op) { const it = buscar(el.dataset.k); it.sel = { ...it.sel, [el.dataset.op]: el.value }; guardar(GUARDA, items); }
});
lista.addEventListener("input", (e) => {
  if (e.target.dataset.nota) { buscar(e.target.dataset.nota).nota = e.target.value; guardar(GUARDA, items); }
});

/* ===== Datos del pedido: se recuerdan para la próxima vez ===== */
const fecha = $("#cfe"), sinFecha = $("#csf");
function minimoFecha() {
  const dias = +cfg().dias || 0, d = new Date();
  d.setDate(d.getDate() + dias);
  fecha.min = d.toLocaleDateString("en-CA");
  $("#cfe-h").textContent = dias ? `Necesitamos al menos ${dias} ${dias === 1 ? "día" : "días"}. Si es urgente, dínoslo en las notas.` : "";
}
function restaurarDatos() {
  const d = leer(DATOS, {});
  for (const [k, v] of Object.entries(d)) {
    const campos = form.querySelectorAll(`[name="${k}"]`);
    campos.forEach((c) => { if (c.type === "radio") c.checked = c.value === v; else if (c.type === "checkbox") c.checked = !!v; else c.value = v; });
  }
  envio();
  fecha.disabled = sinFecha.checked;
}
function guardarDatos() {
  const d = {};
  for (const el of form.elements) {
    if (!el.name || el.name === "fecha") continue;
    if (el.type === "radio") { if (el.checked) d[el.name] = el.value; } else if (el.type === "checkbox") d[el.name] = el.checked; else d[el.name] = el.value;
  }
  guardar(DATOS, d);
}
function envio() {
  const caja = $("#dir-c");
  if (caja) caja.hidden = form.elements.entrega?.value !== "Envío a domicilio";
}
form.addEventListener("change", (e) => {
  if (e.target.name === "entrega") envio();
  // Elegir una forma de pago con descuento prende el interruptor, y una sin descuento lo apaga.
  if (e.target.name === "pago" && $("#cef")) {
    let con = [];
    try { con = JSON.parse(cfg().con || "[]"); } catch {}
    if (e.target.value) $("#cef").checked = con.includes(e.target.value);
  }
  if (e.target === $("#cef") && $("#pg")?.value) {
    let con = [];
    try { con = JSON.parse(cfg().con || "[]"); } catch {}
    if (con.includes($("#pg").value) !== e.target.checked) $("#pg").value = "";
  }
  pintarTotal();
  if (e.target === sinFecha) { fecha.disabled = sinFecha.checked; if (sinFecha.checked) error(fecha, ""); }
  guardarDatos();
});
form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") validar(); });

function error(campo, msj) {
  campo.setAttribute("aria-invalid", !!msj);
  document.getElementById(campo.id + "-e").textContent = msj;
  return !msj;
}
function validar() {
  const nombre = form.elements.nombre, dir = form.elements.direccion;
  const hoy = fecha.min;
  const ok = [
    error(nombre, nombre.value.trim().length >= 2 ? "" : "Escribe tu nombre para saber con quién hablamos."),
    sinFecha.checked || error(fecha, !fecha.value ? "Elige la fecha o marca «No tengo fecha fija»." : fecha.value < hoy ? "Esa fecha está muy pronto. Elige otra o cuéntanos en las notas." : ""),
    !dir || $("#dir-c").hidden || error(dir, dir.value.trim().length >= 8 ? "" : "Escribe la dirección completa, con colonia."),
  ];
  return ok.every(Boolean);
}

const largo = (v) => new Date(v + "T12:00:00").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
function folio() {
  const d = new Date();
  return `CN-${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function mensaje() {
  const v = Object.fromEntries(new FormData(form));
  const c = cfg(), t = total(), desc = +c.desc || 0;
  const lineas = [c.saludo || "¡Hola! Quiero hacer este pedido:", `*Folio:* ${folio()}`, ""];
  items.forEach((it, i) => {
    lineas.push(`*${i + 1}. ${it.nombre}* × ${it.q} ${it.u}`);
    const sel = Object.entries(it.sel || {}).filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`);
    if (sel.length) lineas.push(`   ${sel.join(" · ")}`);
    if (it.nota.trim()) lineas.push(`   Detalles: ${it.nota.trim()}`);
    if (it.p) lineas.push(`   Desde ${moneda.format(it.p)}${it.pu ? " " + it.pu : ""}`);
  });
  const k = cuentas();
  if (k?.suma) {
    lineas.push("");
    if (k.desc || k.iva) lineas.push(`Subtotal: ${moneda.format(k.suma)}`);
    if (k.desc) lineas.push(`Descuento por efectivo o transferencia (${k.desc}%): −${moneda.format(k.menos)}`);
    if (k.iva) lineas.push(`IVA (${k.iva}%): +${moneda.format(k.mas)}`);
    lineas.push(`*Total aproximado:* ${moneda.format(k.final)}`);
  }
  lineas.push("", `*Nombre:* ${v.nombre.trim()}`, `*Para cuándo:* ${sinFecha.checked ? "Sin fecha fija" : largo(v.fecha)}`);
  lineas.push(`*Entrega:* ${v.entrega === "Envío a domicilio" ? `Envío a domicilio: ${String(v.direccion || "").trim()}` : "Recojo en el local"}`);
  if (v.pago) lineas.push(`*Pago:* ${v.pago}`);
  lineas.push(`*Diseño:* ${v.diseno || "Aún no sé"}`);
  if (v.efectivo) lineas.push("*Descuento:* Pago en efectivo o transferencia");
  if (v.factura) lineas.push("*Factura:* Sí, la necesito (+IVA)");
  if (v.notas?.trim()) lineas.push(`*Notas:* ${v.notas.trim()}`);
  return lineas.join("\n");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!items.length) return;
  if (!validar()) return form.querySelector("[aria-invalid=true]").focus();
  guardarDatos();
  open(`${cfg().wa}?text=${encodeURIComponent(mensaje())}`, "_blank", "noopener");
  enviado = true;
  pintar();
  $("#cvaciar").focus();
});

$("#cvaciar").addEventListener("click", () => {
  items = [];
  enviado = false;
  guardar(GUARDA, items);
  contar();
  pintar();
  $("#cvac button").focus();
});

/* ===== Abrir y cerrar ===== */
function abrir() {
  enviado = false;
  sincronizar();
  minimoFecha();
  pintar();
  dlg.showModal();
  (lista.querySelector("input") || $("#cvac button")).focus();
}
dlg.addEventListener("click", (e) => {
  if (e.target === dlg) return dlg.close(); // clic en el fondo oscuro
  const c = e.target.closest("[data-cerrar]");
  if (!c) return;
  dlg.close();
  if (c.dataset.ir) document.querySelector(c.dataset.ir).scrollIntoView();
});
dlg.addEventListener("close", () => { contar(); $("#cb")?.focus({ preventScroll: true }); });
$("#aviso button").addEventListener("click", () => { $("#aviso").classList.remove("on"); abrir(); });

/** Se llama al cargar y cada vez que el catálogo se vuelve a pintar (admin o datos nuevos). */
export function iniciarCarrito() {
  sincronizar();
  contar();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".add");
  if (b) agregar(b.closest(".pr"), b);
  if (e.target.closest("#cb")) abrir();
});
restaurarDatos();
