// daily-brief-deepread: proxy for the 一键精读 button. No secrets in this file.
const ORIGIN = "https://daily-brief-csc.pages.dev";
const hits = new Map(); // best-effort, per isolate
const fails = new Map();
const MAX_PER_DAY = 5, MAX_FAILS = 10;

function cors(extra = {}) {
  return { "Access-Control-Allow-Origin": ORIGIN, "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400", ...extra };
}
function json(status, obj) {
  return new Response(JSON.stringify(obj), { status, headers: cors({ "Content-Type": "application/json; charset=utf-8" }) });
}
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
function bump(map, key, max) {
  const day = new Date().toISOString().slice(0, 10);
  const k = day + key; const n = (map.get(k) || 0) + 1; map.set(k, n);
  if (map.size > 500) for (const kk of map.keys()) { if (!kk.startsWith(day)) map.delete(kk); }
  return n <= max;
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (request.method === "OPTIONS") {
      if (origin !== ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors() });
    }
    if (request.method !== "POST") return new Response("method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } });
    if (origin !== ORIGIN) return new Response("forbidden", { status: 403 });
    const ip = request.headers.get("CF-Connecting-IP") || "?";
    if (!bump(hits, "all", MAX_PER_DAY)) return json(429, { error: "今天的次数用完了" });
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json(400, { error: "bad json" }); }
    const pass = typeof body.passphrase === "string" ? body.passphrase : "";
    if (!env.PASSPHRASE || !pass || !(await safeEqual(pass, env.PASSPHRASE))) {
      if (!bump(fails, ip, MAX_FAILS)) return json(429, { error: "too many attempts" });
      return json(401, { error: "口令不对" });
    }
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const arxivUrl = typeof body.arxivUrl === "string" ? body.arxivUrl.trim() : "";
    const issueDate = typeof body.issueDate === "string" ? body.issueDate.trim() : "";
    let u; try { u = new URL(arxivUrl); } catch { return json(400, { error: "bad url" }); }
    const hostOk = u.protocol === "https:" && (u.hostname === "arxiv.org" || u.hostname === "www.arxiv.org");
    if (!hostOk || !title || title.length > 300 || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) return json(400, { error: "invalid fields" });
    const r = await fetch(env.WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.WEBHOOK_SECRET },
      body: JSON.stringify({ title, arxivUrl: u.href, issueDate, passphrase: pass }),
    });
    return json(r.ok ? 202 : 502, { queued: r.ok, upstream: r.status });
  },
};
