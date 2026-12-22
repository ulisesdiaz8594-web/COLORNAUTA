import { json, protegido, leerContenido, CLAVE } from "../../lib/cn.js";

const MAX_BYTES = 600_000;
const texto = (v, n = 2000) => typeof v === "string" && v.length <= n;

/** Revisión mínima para que un error del navegador no deje la página rota. */
function revisar(c) {
  if (!c || typeof c !== "object") return "Faltan datos.";
  const { sitio, productos, diseno } = c;
  if (!sitio?.negocio || !texto(sitio.negocio.nombre, 80) || !/^\d{10,15}$/.test(String(sitio.negocio.whatsapp || "").replace(/\D/g, ""))) return "Revisa el nombre y el WhatsApp del negocio.";
  if (!Array.isArray(sitio.categorias) || !sitio.pagos || !Array.isArray(sitio.pagos.metodos)) return "Faltan categorías o formas de pago.";
  if (!Array.isArray(productos) || productos.length > 400) return "La lista de productos no es válida.";
  const ids = new Set();
  for (const p of productos) {
    if (!texto(p?.id, 60) || !/^[a-z0-9-]+$/.test(p.id) || ids.has(p.id)) return `Clave de producto repetida o no válida: ${p?.id}`;
    ids.add(p.id);
    if (!texto(p.nombre, 120) || !p.nombre.trim()) return "Hay un producto sin nombre.";
  }
  if (!diseno || typeof diseno !== "object") return "Falta el diseño.";
  return "";
}

export async function onRequestPost(context) {
  const no = await protegido(context);
  if (no) return no;
  const { request, env } = context;
  const cuerpo = await request.text();
  if (cuerpo.length > MAX_BYTES) return json({ error: "Es demasiado contenido para guardar de una vez." }, 413);
  let c;
  try { c = JSON.parse(cuerpo); } catch { return json({ error: "Datos no válidos." }, 400); }
  const problema = revisar(c);
  if (problema) return json({ error: problema }, 422);
  const actual = await leerContenido(env, request);
  if (c.base && actual.version && c.base !== actual.version && !c.forzar)
    return json({ error: "Alguien guardó cambios desde otra pestaña o equipo. Recarga para verlos o guarda de todos modos.", conflicto: true }, 409);
  const nuevo = { sitio: c.sitio, productos: c.productos, diseno: c.diseno, version: new Date().toISOString() };
  if (actual.version !== "repo") await env.CN.put(`${CLAVE}:anterior`, JSON.stringify(actual));
  await env.CN.put(CLAVE, JSON.stringify(nuevo));
  return json({ ok: true, version: nuevo.version });
}
