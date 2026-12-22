import { json, leerContenido } from "../../lib/cn.js";

/** Contenido público de la página (lo usan la página y el admin). */
export async function onRequestGet({ env, request }) {
  return json(await leerContenido(env, request), 200, { "Cache-Control": "no-cache" });
}
