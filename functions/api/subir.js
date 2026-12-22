import { json, protegido } from "../../lib/cn.js";

const TIPOS = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };
const MAX = 2_000_000;

/** Guarda una foto en KV y devuelve su dirección pública (/media/...). */
export async function onRequestPost(context) {
  const no = await protegido(context);
  if (no) return no;
  const { request, env } = context;
  const tipo = (request.headers.get("Content-Type") || "").split(";")[0];
  if (!TIPOS[tipo]) return json({ error: "Sube una foto en WebP, JPG, PNG o AVIF." }, 415);
  const datos = await request.arrayBuffer();
  if (!datos.byteLength || datos.byteLength > MAX) return json({ error: "La foto debe pesar menos de 2 MB." }, 413);
  const clave = `${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}.${TIPOS[tipo]}`;
  await env.CN.put(`foto:${clave}`, datos, { metadata: { tipo } });
  return json({ ok: true, url: `/media/${clave}` });
}
