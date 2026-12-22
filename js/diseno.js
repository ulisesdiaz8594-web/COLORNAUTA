// Diseño editable desde el admin: colores y tipografías por elemento.
// Lo usan build.mjs y functions/index.js (para escribirlo en el HTML), el admin (formularios)
// y app.js (vista previa en vivo). Los valores por omisión son los de la marca.

/** Colores: clave en data/diseno.json → variable CSS. */
export const COLORES = [
  { grupo: "Página", items: [
    ["papel", "--papel", "#f7f5ff", "Fondo de la página"],
    ["hoja", "--hoja", "#ffffff", "Tarjetas, barra de menú y formularios"],
    ["tinta", "--tinta", "#1a1333", "Texto"],
    ["gris", "--gris", "#5a5480", "Texto secundario"],
    ["linea", "--linea", "#dcd7f0", "Líneas y bordes"],
    ["magenta", "--magenta", "#d81b72", "Botones principales"],
    ["botonTexto", "--boton-texto", "#ffffff", "Texto de los botones principales"],
    ["textoMagenta", "--texto-magenta", "#c4125f", "Acento en textos"],
    ["verde", "--verde", "#0a7541", "Descuento"],
  ] },
  { grupo: "Bandas oscuras (inicio, catálogo, reseñas y contacto)", items: [
    ["noche", "--noche", "#1e0c5e", "Fondo de las bandas"],
    ["noche2", "--noche-2", "#2d1a78", "Tarjetas sobre las bandas"],
    ["nocheTexto", "--nt", "#ffffff", "Texto"],
    ["nocheGris", "--ng", "#d5cff3", "Texto secundario"],
    ["nocheLinea", "--nl", "#4a3799", "Líneas y bordes"],
    ["nocheAcento", "--na", "#ff8abb", "Acento en textos"],
    ["nocheVerde", "--nv", "#7ee2a8", "Descuento"],
  ] },
  { grupo: "Toques de color", items: [
    ["rosa", "--rosa", "#ff7ab5", "Rosa (preguntas y mapa)"],
    ["amarillo", "--amarillo", "#ffe14d", "Amarillo (calificación)"],
    ["cian", "--cian", "#6fd3f5", "Cian (foco del teclado)"],
    ["whatsapp", "--wa", "#25d366", "Botón flotante de WhatsApp"],
    ["paso1", "--p1", "#e91e7b", "Número 1 de «Así de fácil es pedir»"],
    ["paso2", "--p2", "#1d8fe0", "Número 2"],
    ["paso3", "--p3", "#5aa63a", "Número 3"],
  ] },
  { grupo: "Logo", items: [
    ["logo1", "--l1", "#e91e7b", "Letra C"],
    ["logo2", "--l2", "#f5cf1b", "Letra o"],
    ["logo3", "--l3", "#38b9ea", "Letra l"],
    ["logo4", "--l4", "#6fb33d", "Letra o"],
    ["logo5", "--l5", "#b570ab", "Letra r"],
  ] },
  { grupo: "Modo oscuro del celular", oscuro: true, items: [
    ["oPapel", "--papel", "#120a33", "Fondo de la página"],
    ["oHoja", "--hoja", "#1f1548", "Tarjetas, barra de menú y formularios"],
    ["oTinta", "--tinta", "#ffffff", "Texto"],
    ["oGris", "--gris", "#cbc5e8", "Texto secundario"],
    ["oLinea", "--linea", "#3a2d72", "Líneas y bordes"],
    ["oTextoMagenta", "--texto-magenta", "#ff8abb", "Acento en textos"],
    ["oVerde", "--verde", "#7ee2a8", "Descuento"],
  ] },
];

/** Paletas de partida que la diseñadora puede aplicar y luego ajustar. */
export const PALETAS = {
  Colornauta: {},
  Cosmos: { papel: "#f3f1ff", noche: "#151030", noche2: "#251d4c", magenta: "#ff3d94", textoMagenta: "#d4126a", rosa: "#ff7ab8", cian: "#5bcef2" },
  Aurora: { papel: "#f1f0fd", tinta: "#2a2350", gris: "#645e8c", linea: "#d9d5f3", magenta: "#6f4fe8", textoMagenta: "#5b3bd6", noche: "#251a5e", noche2: "#33287a", nocheAcento: "#c4b5ff", rosa: "#f472b6", paso1: "#6f4fe8" },
  Atardecer: { papel: "#fff4ec", tinta: "#4a2430", gris: "#86545f", linea: "#f0d6c8", magenta: "#d9433c", textoMagenta: "#b8322c", noche: "#3a1630", noche2: "#552443", nocheAcento: "#ffb48a", rosa: "#ff8a7a", paso1: "#d9433c", paso2: "#ff9f1c" },
  Menta: { papel: "#eef8f4", tinta: "#12383a", gris: "#476f6d", linea: "#cfe6dd", magenta: "#0b8f6c", textoMagenta: "#087a5c", noche: "#0f2e3a", noche2: "#18414f", nocheAcento: "#8ff0cf", rosa: "#7fe3c2", paso1: "#0b8f6c", paso2: "#3b9cf0", paso3: "#8b5cf6" },
};

/** Tipografías del catálogo. local: ya vive en /fonts (no se descarga de Google). */
export const FUENTES = [
  { n: "Fredoka", g: "sans-serif", w: [300, 400, 500, 600, 700], local: true },
  { n: "Nunito", g: "sans-serif", w: [200, 300, 400, 500, 600, 700, 800, 900], local: true },
  { n: "Poppins", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Montserrat", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Quicksand", g: "sans-serif", w: [300, 400, 500, 600, 700] },
  { n: "Baloo 2", g: "sans-serif", w: [400, 500, 600, 700, 800] },
  { n: "Comfortaa", g: "sans-serif", w: [300, 400, 500, 600, 700] },
  { n: "Outfit", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900] },
  { n: "Sora", g: "sans-serif", w: [300, 400, 500, 600, 700, 800] },
  { n: "Plus Jakarta Sans", g: "sans-serif", w: [300, 400, 500, 600, 700, 800], i: true },
  { n: "DM Sans", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Inter", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Work Sans", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Rubik", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Raleway", g: "sans-serif", w: [300, 400, 500, 600, 700, 800, 900], i: true },
  { n: "Josefin Sans", g: "sans-serif", w: [300, 400, 500, 600, 700], i: true },
  { n: "Space Grotesk", g: "sans-serif", w: [300, 400, 500, 600, 700] },
  { n: "Lato", g: "sans-serif", w: [300, 400, 700, 900], i: true },
  { n: "Open Sans", g: "sans-serif", w: [300, 400, 500, 600, 700, 800], i: true },
  { n: "Oswald", g: "sans-serif", w: [300, 400, 500, 600, 700] },
  { n: "Bebas Neue", g: "sans-serif", w: [400] },
  { n: "Anton", g: "sans-serif", w: [400] },
  { n: "Archivo Black", g: "sans-serif", w: [400] },
  { n: "Righteous", g: "sans-serif", w: [400] },
  { n: "Bungee", g: "sans-serif", w: [400] },
  { n: "Chewy", g: "sans-serif", w: [400] },
  { n: "Playfair Display", g: "serif", w: [400, 500, 600, 700, 800, 900], i: true },
  { n: "Lora", g: "serif", w: [400, 500, 600, 700], i: true },
  { n: "DM Serif Display", g: "serif", w: [400], i: true },
  { n: "Abril Fatface", g: "serif", w: [400] },
  { n: "Lobster", g: "cursive", w: [400] },
  { n: "Pacifico", g: "cursive", w: [400] },
  { n: "Caveat", g: "cursive", w: [400, 500, 600, 700] },
  { n: "Dancing Script", g: "cursive", w: [400, 500, 600, 700] },
];
export const fuente = (n) => FUENTES.find((f) => f.n === n);

/** Elementos con tipografía propia. Su tamaño se multiplica por --z-<clave> en index.html. */
export const TIPOS = [
  ["titular", "Titular principal", "h1", "Fredoka", 700],
  ["titulos", "Títulos de sección", "h2", "Fredoka", 600],
  ["subtitulos", "Subtítulos y nombres de producto", "h3,h4", "Fredoka", 600],
  ["texto", "Texto general", "body", "Nunito", 400],
  ["botones", "Botones", ".btn,.q,.add,.cb", "Fredoka", 600],
  ["menu", "Menú", ".bar nav a", "Nunito", 600],
  ["filtros", "Filtros del catálogo", ".ch", "Fredoka", 500],
  ["minimos", "Pedido mínimo", ".min", "Nunito", 700],
  ["precios", "Precios", ".pz b", "Nunito", 700],
  ["preguntas", "Preguntas frecuentes", "summary", "Fredoka", 500],
  ["resenas", "Reseñas", "blockquote", "Nunito", 600],
  ["numeros", "Números grandes (pasos y calificación)", ".steps li::before,.nota b", "Fredoka", 700],
  ["logo", "Logo", ".logo", "Fredoka", 700],
].map(([k, l, sel, f, w]) => ({ k, l, sel, d: { fuente: f, peso: w } }));

const HEX = /^#[0-9a-f]{3,8}$/i;
const NOMBRE = /^[A-Za-z0-9][A-Za-z0-9 ]{0,39}$/;
const num = (v, a, b, d) => (v !== "" && v != null && Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);

export function color(d, k) {
  const v = d?.colores?.[k];
  if (HEX.test(v || "")) return v;
  for (const g of COLORES) for (const [c, , def] of g.items) if (c === k) return def;
  return "#000000";
}

/** Normaliza una tipografía: {fuente, generica, peso, tamano, espaciado, mayusculas, cursiva}. */
export function tipo(d, t) {
  const x = { ...t.d, ...(d?.tipografias?.[t.k] || {}) };
  const nombre = NOMBRE.test(String(x.fuente || "").trim()) ? String(x.fuente).trim() : t.d.fuente;
  const f = fuente(nombre);
  let peso = num(x.peso, 100, 900, t.d.peso);
  if (f) peso = f.w.reduce((a, b) => (Math.abs(b - peso) < Math.abs(a - peso) ? b : a));
  return { fuente: nombre, generica: f ? f.g : "sans-serif", peso, tamano: num(x.tamano, 50, 200, 100), espaciado: num(x.espaciado, -10, 40, null), mayusculas: !!x.mayusculas, cursiva: !!x.cursiva, catalogo: f };
}

/** CSS que pisa los valores por omisión de index.html. */
export function disenoCSS(d = {}) {
  const raiz = [], oscuro = [];
  for (const g of COLORES) for (const [k, v] of g.items) (g.oscuro ? oscuro : raiz).push(`${v}:${color(d, k)}`);
  let css = `:root{${raiz.join(";")}}`;
  if (d.modoOscuro === false) {
    const claro = ["papel", "hoja", "tinta", "gris", "linea", "textoMagenta", "verde"].map((k) => COLORES[0].items.find((x) => x[0] === k)).map(([k, v]) => `${v}:${color(d, k)}`);
    css += `:root{color-scheme:light}@media(prefers-color-scheme:dark){:root{${claro.join(";")}}}`;
  } else css += `@media(prefers-color-scheme:dark){:root{${oscuro.join(";")}}}`;
  const vars = [];
  for (const t of TIPOS) {
    const x = tipo(d, t);
    if (x.tamano !== 100) vars.push(`--z-${t.k}:${x.tamano / 100}`);
    const reglas = [];
    if (x.fuente !== t.d.fuente) reglas.push(`font-family:"${x.fuente}",${x.generica}`);
    if (x.peso !== t.d.peso) reglas.push(`font-weight:${x.peso}`);
    if (x.espaciado != null) reglas.push(`letter-spacing:${x.espaciado / 100}em`);
    if (x.mayusculas) reglas.push("text-transform:uppercase");
    if (x.cursiva) reglas.push("font-style:italic");
    if (reglas.length) css += `${t.sel}{${reglas.join(";")}}`;
  }
  if (vars.length) css += `:root{${vars.join(";")}}`;
  return css.replace(/</g, "");
}

/** Dirección de Google Fonts para las tipografías que no viven en /fonts, o "" si no hace falta. */
export function fuentesURL(d = {}) {
  const pedir = new Map();
  for (const t of TIPOS) {
    const x = tipo(d, t);
    if (x.catalogo?.local) continue;
    const p = pedir.get(x.fuente) || { f: x.catalogo, w: new Set(), i: false };
    p.w.add(x.peso);
    if (x.cursiva && x.catalogo?.i) p.i = true;
    pedir.set(x.fuente, p);
  }
  if (!pedir.size) return "";
  const familias = [...pedir].map(([n, p]) => {
    const fam = "family=" + encodeURIComponent(n).replace(/%20/g, "+");
    if (!p.f) return fam; // fuente escrita a mano: se pide sin pesos para que no falle
    const w = [...p.w].sort((a, b) => a - b);
    return p.i ? `${fam}:ital,wght@${[...w.map((x) => "0," + x), ...w.map((x) => "1," + x)].join(";")}` : `${fam}:wght@${w.join(";")}`;
  });
  return `https://fonts.googleapis.com/css2?${familias.join("&")}&display=swap`;
}

/** Lo que va en la zona <!--diseno--> del <head>. */
export function disenoHTML(d = {}) {
  const url = fuentesURL(d);
  const papel = color(d, "papel"), papelOscuro = d.modoOscuro === false ? papel : color(d, "oPapel");
  return `<meta name="theme-color" content="${papel}" media="(prefers-color-scheme: light)">` +
    `<meta name="theme-color" content="${papelOscuro}" media="(prefers-color-scheme: dark)">` +
    (url ? `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${url.replace(/&/g, "&amp;")}">` : "") +
    `<style id="cnd">${disenoCSS(d)}</style>`;
}
