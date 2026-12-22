import { json, mismoOrigen, verificarContrasena, crearSesion, cookie } from "../../lib/cn.js";

const MAX = 8, VENTANA = 900; // 8 intentos fallidos por IP cada 15 minutos

export async function onRequestPost({ request, env }) {
  if (!mismoOrigen(request)) return json({ error: "Origen no permitido" }, 403);
  if (!env.ADMIN_HASH || !env.SESSION_SECRET) return json({ error: "Falta configurar la contraseña en Cloudflare." }, 500);
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const clave = `intentos:${ip}`;
  const intentos = +(await env.CN.get(clave)) || 0;
  if (intentos >= MAX) return json({ error: "Demasiados intentos. Espera 15 minutos y vuelve a probar." }, 429);
  let datos = {};
  try { datos = await request.json(); } catch {}
  const ok = await verificarContrasena(env, datos.usuario || "", datos.contrasena || "");
  if (!ok) {
    await env.CN.put(clave, String(intentos + 1), { expirationTtl: VENTANA });
    return json({ error: "Usuario o contraseña incorrectos." }, 401);
  }
  if (intentos) await env.CN.delete(clave);
  return json({ ok: true }, 200, { "Set-Cookie": cookie(await crearSesion(env)) });
}
