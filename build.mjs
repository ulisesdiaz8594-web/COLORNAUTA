// Escribe el contenido de data/*.json dentro de index.html para que Google, ChatGPT y Gemini
// lo lean sin ejecutar JavaScript. También genera robots.txt, sitemap.xml y llms.txt.
// Uso: node build.mjs   (no necesita instalar nada)
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { zonas, huella, preguntas, horarios, waBase } from "./js/render.js";

const ruta = (f) => new URL(f, import.meta.url);
const leer = (f) => readFileSync(ruta(f), "utf8");
const sitio = JSON.parse(leer("data/sitio.json"));
const datos = JSON.parse(leer("data/productos.json"));
const { negocio } = sitio;
const dominio = String(negocio.dominio || "").trim().replace(/^(?!https?:\/\/)(?=.)/, "https://").replace(/\/+$/, "");
const abs = (p) => (dominio ? `${dominio}/${p}` : p);
const productos = datos.productos.filter((p) => p.activo !== false);
const qa = preguntas(sitio);
const hs = horarios(sitio);

const negocioLD = {
  "@type": "LocalBusiness", "@id": abs("#negocio"), name: negocio.nombre, slogan: "Tu estilo, impreso",
  description: "Imprenta y personalización en Guadalajara: playeras con DTF, serigrafía, bordado, sublimado, tarjetas, lonas, stickers, acrílico y souvenirs.",
  telephone: "+" + String(negocio.whatsapp).replace(/\D/g, ""), image: abs("img/og-colornauta.jpg"), ...(dominio && { url: dominio + "/" }),
  address: { "@type": "PostalAddress", ...(negocio.direccion && { streetAddress: negocio.direccion }), addressLocality: "Guadalajara", addressRegion: "Jalisco", addressCountry: "MX" },
  areaServed: "Guadalajara, Jalisco", hasMap: negocio.mapa, sameAs: [`https://instagram.com/${negocio.instagram}`],
  openingHoursSpecification: hs.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.en, opens: h.abre, closes: h.cierra })),
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Productos de impresión", itemListElement: productos.map((p) => ({ "@type": "Offer", ...(+p.precioDesde && { priceSpecification: { "@type": "PriceSpecification", minPrice: +p.precioDesde, priceCurrency: "MXN" } }), itemOffered: { "@type": "Service", name: p.nombre, description: p.descripcion } })) },
};
const faqLD = { "@type": "FAQPage", mainEntity: qa.map((q) => ({ "@type": "Question", name: q.pregunta, acceptedAnswer: { "@type": "Answer", text: q.respuesta } })) };
const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": [negocioLD, faqLD] }).replace(/</g, "\\u003c");

const seo = [
  dominio && `<link rel="canonical" href="${dominio}/">`,
  dominio && `<meta property="og:url" content="${dominio}/">`,
  `<meta property="og:image" content="${abs("img/og-colornauta.jpg")}">`,
  `<script type="application/ld+json">${ld}</script>`,
].filter(Boolean).join("\n");

let html = leer("index.html");
function poner(re, valor, nombre) {
  if (!re.test(html)) throw new Error(`index.html: falta la zona «${nombre}»`);
  html = html.replace(re, (_, a, b) => a + valor + b);
}
poner(/(<!--seo-->)[\s\S]*?(<!--\/seo-->)/, `\n${seo}\n`, "seo");
for (const [k, v] of Object.entries(zonas(sitio, datos))) poner(new RegExp(`(data-r="${k}"[^>]*><!--r-->)[\\s\\S]*?(<!--/r-->)`), v, k);
poner(/(<html[^>]*data-v=")[^"]*(")/, huella(sitio, datos), "data-v");
html = html.replace(/(data-wa(?: href)?=")https:\/\/wa\.me\/\d+/g, `$1${waBase(sitio)}`).replace(/(data-mapa href=")[^"]*/g, (_, a) => a + negocio.mapa);
writeFileSync(ruta("index.html"), html);

writeFileSync(ruta("robots.txt"), `User-agent: *\nAllow: /\n${dominio ? `\nSitemap: ${dominio}/sitemap.xml\n` : ""}`);
if (dominio) writeFileSync(ruta("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${dominio}/</loc></url>\n</urlset>\n`);
else rmSync(ruta("sitemap.xml"), { force: true });

writeFileSync(ruta("llms.txt"), `# ${negocio.nombre}

> Imprenta y personalización en ${negocio.ciudad}, México. Cotizaciones por WhatsApp: [${negocio.whatsappVisible}](${waBase(sitio)}).

${dominio ? `- [Página web](${dominio}/)\n` : ""}- [Instagram](https://instagram.com/${negocio.instagram})
- Ubicación: [${negocio.direccion || negocio.ciudad}](${negocio.mapa})
${hs.map((h) => `- Horario: ${h.dias}, ${h.horas}`).join("\n")}

## Productos

${productos.map((p) => `- ${p.nombre} (${p.categoria}): ${p.descripcion}${p.minimo ? ` ${p.minimo}.` : ""}`).join("\n")}

## Servicios de diseño

${sitio.servicios.filter((s) => s.activo !== false).map((s) => `- ${s.nombre}: ${s.descripcion}`).join("\n")}

## Preguntas frecuentes

${qa.map((q) => `### ${q.pregunta}\n\n${q.respuesta}`).join("\n\n")}
`);
console.log(`Listo: ${productos.length} productos.${dominio ? ` Dominio: ${dominio}` : " Falta el dominio (data/sitio.json → negocio.dominio) para generar el sitemap."}`);
