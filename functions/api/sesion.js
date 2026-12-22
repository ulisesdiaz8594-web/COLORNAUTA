import { json, sesionValida } from "../../lib/cn.js";

export async function onRequestGet({ request, env }) {
  return json({ ok: await sesionValida(env, request) });
}
