/** Fotos subidas desde el admin. El nombre es único, así que se pueden guardar en caché para siempre. */
export async function onRequestGet({ params, env }) {
  const clave = String(params.clave || "");
  if (!/^[a-f0-9]{16}\.(webp|jpg|png|avif)$/.test(clave)) return new Response("No encontrada", { status: 404 });
  const { value, metadata } = await env.CN.getWithMetadata(`foto:${clave}`, { type: "arrayBuffer", cacheTtl: 86400 });
  if (!value) return new Response("No encontrada", { status: 404 });
  return new Response(value, { headers: { "Content-Type": metadata?.tipo || "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
