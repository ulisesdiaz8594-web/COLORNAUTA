import { json, protegido, CLAVE } from "../../lib/cn.js";

/** Vuelve al contenido de antes del último guardado (y el actual queda como «anterior»). */
export async function onRequestPost(context) {
  const no = await protegido(context);
  if (no) return no;
  const { env } = context;
  const anterior = await env.CN.get(`${CLAVE}:anterior`);
  if (!anterior) return json({ error: "No hay un guardado anterior al cual volver." }, 404);
  const actual = await env.CN.get(CLAVE);
  const c = JSON.parse(anterior);
  c.version = new Date().toISOString();
  await env.CN.put(CLAVE, JSON.stringify(c));
  if (actual) await env.CN.put(`${CLAVE}:anterior`, actual);
  return json({ ok: true, contenido: c });
}
