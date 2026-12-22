// Utilidades del servidor (Cloudflare Pages Functions): sesión, contraseña y contenido en KV.
// Secretos que se configuran en Cloudflare (nunca en el repositorio):
//   ADMIN_USER      usuario del admin («admin»)
//   ADMIN_HASH      hash PBKDF2 de la contraseña: pbkdf2$<iteraciones>$<sal base64>$<hash base64>
//   SESSION_SECRET  texto al azar para firmar la sesión
// Enlace KV: CN (contenido, fotos subidas y límite de intentos).
const enc = new TextEncoder();
export const SESION = "cn_s";
const HORAS = 12;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (buf) => b64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function iguales(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

async function firmar(secreto, texto) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, enc.encode(texto)));
}

export async function verificarContrasena(env, usuario, contrasena) {
  const [alg, it, sal, hash] = String(env.ADMIN_HASH || "").split("$");
  if (alg !== "pbkdf2" || !hash) return false;
  const k = await crypto.subtle.importKey("raw", enc.encode(String(contrasena)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: deB64(sal), iterations: +it }, k, 256);
  const okUsuario = iguales(String(usuario).trim().toLowerCase(), String(env.ADMIN_USER || "admin").toLowerCase());
  return iguales(b64(bits), hash) && okUsuario;
}

export async function crearSesion(env) {
  const v = `${Date.now() + HORAS * 3600e3}.${crypto.randomUUID()}`;
  return `${v}.${await firmar(env.SESSION_SECRET, v)}`;
}

export function cookie(valor, maxAge) {
  return `${SESION}=${valor}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge ?? HORAS * 3600}`;
}

export async function sesionValida(env, request) {
  const c = (request.headers.get("Cookie") || "").split(/;\s*/).find((x) => x.startsWith(SESION + "="));
  if (!c || !env.SESSION_SECRET) return false;
  const v = c.slice(SESION.length + 1), i = v.lastIndexOf(".");
  if (i < 0) return false;
  const datos = v.slice(0, i);
  if (!iguales(v.slice(i + 1), await firmar(env.SESSION_SECRET, datos))) return false;
  return +datos.split(".")[0] > Date.now();
}

export function json(datos, estado = 200, extra = {}) {
  return new Response(JSON.stringify(datos), { status: estado, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
}

/** Las peticiones que cambian algo deben venir de la misma página (contra CSRF). */
export function mismoOrigen(request) {
  const o = request.headers.get("Origin");
  return !!o && new URL(o).host === new URL(request.url).host;
}

/** Protege una ruta del admin: sesión válida y, si escribe, mismo origen. */
export async function protegido(context) {
  const { request, env } = context;
  if (request.method !== "GET" && !mismoOrigen(request)) return json({ error: "Origen no permitido" }, 403);
  if (!(await sesionValida(env, request))) return json({ error: "Tu sesión terminó. Vuelve a entrar." }, 401);
  return null;
}

export const CLAVE = "contenido";

/** Contenido vigente: lo que guardó el admin o, si nunca ha guardado, lo del repositorio. */
export async function leerContenido(env, request) {
  const guardado = env.CN && (await env.CN.get(CLAVE));
  if (guardado) return JSON.parse(guardado);
  const leer = async (p) => {
    const r = await env.ASSETS.fetch(new URL(p, request.url));
    if (!r.ok) throw new Error(`${p}: ${r.status}`);
    return r.json();
  };
  const [sitio, productos, diseno] = await Promise.all(["/data/sitio.json", "/data/productos.json", "/data/diseno.json"].map(leer));
  return { sitio, productos: productos.productos, diseno, version: "repo" };
}
