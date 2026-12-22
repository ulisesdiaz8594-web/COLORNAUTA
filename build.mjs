// Escribe el contenido de data/*.json dentro de index.html para que Google, ChatGPT y Gemini
// lo lean sin ejecutar JavaScript. También genera robots.txt, sitemap.xml y llms.txt,
// y deja en dist/ solo lo que se publica en Cloudflare Pages.
// Uso: node build.mjs   (no necesita instalar nada)
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { componer, preguntas, horarios, waBase, dominioDe } from "./js/render.js";

const ruta = (f) => new URL(f, import.meta.url);
const leer = (f) => readFileSync(ruta(f), "utf8");
const sitio = JSON.parse(leer("data/sitio.json"));
const datos = JSON.parse(leer("data/productos.json"));
const diseno = JSON.parse(leer("data/diseno.json"));
const { negocio } = sitio;
const dominio = dominioDe(sitio);
const productos = datos.productos.filter((p) => p.activo !== false);
const qa = preguntas(sitio);
const hs = horarios(sitio);

writeFileSync(ruta("index.html"), componer(leer("index.html"), sitio, datos, diseno));

writeFileSync(ruta("robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n${dominio ? `\nSitemap: ${dominio}/sitemap.xml\n` : ""}`);
if (dominio) writeFileSync(ruta("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${dominio}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`);
else rmSync(ruta("sitemap.xml"), { force: true });

writeFileSync(ruta("llms.txt"), `# ${negocio.nombre}

> Imprenta y personalización en ${negocio.ciudad}, México. Cotizaciones y pedidos por WhatsApp: [${negocio.whatsappVisible}](${waBase(sitio)}).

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

// dist/: lo que sube a Cloudflare Pages (sin código de servidor, documentación ni .git)
const PUBLICO = ["index.html", "404.html", "_headers", "robots.txt", "sitemap.xml", "llms.txt", "manifest.webmanifest", "admin", "data", "fonts", "img", "js"];
rmSync(ruta("dist"), { recursive: true, force: true });
mkdirSync(ruta("dist"));
for (const f of PUBLICO) if (existsSync(ruta(f))) cpSync(ruta(f), ruta(`dist/${f}`), { recursive: true });

console.log(`Listo: ${productos.length} productos.${dominio ? ` Dominio: ${dominio}` : " Falta el dominio (data/sitio.json → negocio.dominio) para generar el sitemap."}`);
