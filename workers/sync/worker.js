// daily-brief-sync: keeps the reader's own marks and notes (stars, read state, paper status, reading notes)
// in Cloudflare KV so they follow them across devices. One reader, one passphrase. No secrets in this file.
// Separate from the 一键精读 worker; it never calls a model or the bot.
const ORIGINS = ["https://daily-brief-csc.pages.dev", "http://localhost:4173", "http://127.0.0.1:4173"];
const STATE_KEY = "state:v1";
const MAX_BODY = 1024 * 1024;          // 1 MiB per request
const MAX_STATE = 8 * 1024 * 1024;     // refuse to grow past 8 MiB
const KEY_RE = /^daily-brief-(star|read|notes)-[0-9]{4}-[0-9]{2}-[0-9]{2}(:[A-Za-z0-9_-]{1,80})?$|^daily-brief-paper-status$/;
const fails = new Map();               // best-effort, per isolate

function cors(origin, extra = {}) {
  return { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", ...extra };
}
function json(origin, status, obj) {
  return new Response(JSON.stringify(obj), { status, headers: cors(origin, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }) });
}
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
function tooManyFails(ip) {
  const day = new Date().toISOString().slice(0, 10), k = day + ip;
  const n = (fails.get(k) || 0) + 1; fails.set(k, n);
  if (fails.size > 500) for (const kk of fails.keys()) if (!kk.startsWith(day)) fails.delete(kk);
  return n > 10;
}

// Notes merge note by note, so two devices adding notes to the same paper both keep theirs.
// Everything else is last-write-wins per key.
export function mergeNotes(aJson, bJson) {
  let a = [], b = [];
  try { a = JSON.parse(aJson || "[]"); } catch {}
  try { b = JSON.parse(bJson || "[]"); } catch {}
  const stamp = (n) => n.editedAt || n.at || "";
  const by = new Map();
  for (const n of [...a, ...b]) {
    if (!n || typeof n.id !== "string") continue;
    const old = by.get(n.id);
    if (!old || stamp(n) > stamp(old)) by.set(n.id, n);
  }
  return JSON.stringify([...by.values()].sort((x, y) => (x.at || "").localeCompare(y.at || "")));
}
export function mergeItem(key, mine, theirs) {
  if (!mine) return theirs;
  if (!theirs) return mine;
  if (key.startsWith("daily-brief-notes-")) return { v: mergeNotes(mine.v, theirs.v), t: Math.max(mine.t, theirs.t) };
  return theirs.t > mine.t ? theirs : mine;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const ok = ORIGINS.includes(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
    if (request.method !== "POST") return new Response("method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } });
    if (!ok) return new Response("forbidden", { status: 403 });
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json(origin, 413, { error: "too large" });
    let body;
    try { body = JSON.parse(raw); } catch { return json(origin, 400, { error: "bad json" }); }
    const ip = request.headers.get("CF-Connecting-IP") || "?";
    const pass = typeof body.passphrase === "string" ? body.passphrase : "";
    if (!env.PASSPHRASE || !pass || !(await safeEqual(pass, env.PASSPHRASE))) {
      if (tooManyFails(ip)) return json(origin, 429, { error: "too many attempts" });
      return json(origin, 401, { error: "口令不对" });
    }
    const since = Number.isFinite(body.since) ? body.since : 0;
    const changes = body.changes && typeof body.changes === "object" ? body.changes : {};
    const now = Date.now();
    const state = (await env.STORE.get(STATE_KEY, "json")) || { items: {} };
    let dirty = false;
    for (const [key, it] of Object.entries(changes)) {
      if (!KEY_RE.test(key) || !it || typeof it.v !== "string" || it.v.length > 512 * 1024) continue;
      // stamp with server time so devices with wrong clocks cannot win or lose unfairly
      const merged = mergeItem(key, state.items[key], { v: it.v, t: now });
      if (!state.items[key] || merged.v !== state.items[key].v) { state.items[key] = { v: merged.v, t: now }; dirty = true; }
    }
    if (dirty) {
      const out = JSON.stringify(state);
      if (out.length > MAX_STATE) return json(origin, 507, { error: "storage full" });
      await env.STORE.put(STATE_KEY, out);
    }
    const items = {};
    for (const [key, it] of Object.entries(state.items)) if (it.t > since) items[key] = it;
    return json(origin, 200, { now, items });
  },
};
