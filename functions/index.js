import { componer } from "../js/render.js";
import { CLAVE } from "../lib/cn.js";

/** Inicio: si el admin ya guardó cambios, se escriben en el HTML aquí mismo para que
 *  los buscadores y la primera pintura los vean (sin esperar al JavaScript). */
export async function onRequestGet({ request, env }) {
  const base = await env.ASSETS.fetch(new URL("/", request.url));
  if (!env.CN || !base.ok || !(base.headers.get("Content-Type") || "").includes("text/html")) return base;
  const guardado = await env.CN.get(CLAVE);
  if (!guardado) return base;
  const c = JSON.parse(guardado);
  const etiqueta = (base.headers.get("ETag") || base.headers.get("Content-Length") || "x").replace(/\W/g, "");
  const clave = `html:${c.version}:${etiqueta}`;
  let html = await env.CN.get(clave);
  if (!html) {
    html = componer(await base.text(), c.sitio, { productos: c.productos }, c.diseno);
    await env.CN.put(clave, html, { expirationTtl: 30 * 86400 });
  }
  const h = new Headers(base.headers);
  h.delete("Content-Length"); h.delete("ETag"); h.delete("Content-Encoding");
  h.set("Content-Type", "text/html; charset=utf-8");
  h.set("Cache-Control", "no-cache");
  return new Response(html, { headers: h });
}
