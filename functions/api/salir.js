import { json, cookie, mismoOrigen } from "../../lib/cn.js";

export async function onRequestPost({ request }) {
  if (!mismoOrigen(request)) return json({ error: "Origen no permitido" }, 403);
  return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
}
