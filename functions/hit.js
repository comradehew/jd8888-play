const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept" };
export const onRequestOptions = () => new Response(null, { headers: cors });
export async function onRequestPost({ request, env, waitUntil }) {
  if (Number(request.headers.get("Content-Length")) > 8192) return new Response("too big", { status: 413, headers: cors });
  let b = {};
  try { b = await request.json(); } catch (e) { return new Response("bad", { status: 400, headers: cors }); }
  const s = (v, n) => String(v || "").slice(0, n);
  const kind = s(b.kind, 12);
  if (!/^(view|tap|step|env|alive|leave|back|form|net|ref)$/.test(kind)) return new Response("bad", { status: 400, headers: cors });
  const cid = s(b.click_id, 200), source = s(b.source, 40);
  const src = kind === "net" ? await network(request, env, s(b.src, 60)) : s(b.src, 60);
  let firstTap = false;
  if (kind === "tap" && cid) {
    const seen = await env.DB.prepare("SELECT COUNT(*) AS n FROM hits WHERE kind = 'tap' AND click_id = ?").bind(cid).first();
    firstTap = !seen || !seen.n;
  }
  await env.DB.prepare("INSERT INTO hits (created, kind, page, zone, subzone, ad, zone_type, click_id, src, country, campaign, source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), kind, s(b.page, 60), s(b.zone, 40), s(b.subzone, 40), s(b.ad, 40), s(b.zone_type, 20), cid, src, s(request.cf && request.cf.country, 4), s(b.campaign, 40), source).run();
  if (firstTap && env.PP_POSTBACK && source === "propellerads") waitUntil(fetch(env.PP_POSTBACK + encodeURIComponent(cid)).catch(() => {}));
  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
}

/* page mark | network number | network name | address mark
   The address itself is never stored. The mark is a keyed hash, so the same address always gives the same mark,
   and without the key in HIT_KEY it can't be turned back. An IPv6 address counts by its first four groups, one phone or home. */
async function network(request, env, page) {
  const cf = request.cf || {}, ip = request.headers.get("CF-Connecting-IP") || "";
  let mark = "";
  try {
    if (ip && env.HIT_KEY) {
      const enc = new TextEncoder(), key = await crypto.subtle.importKey("raw", enc.encode(env.HIT_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(group(ip))));
      mark = Array.from(sig.slice(0, 6), (x) => x.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  return [page.split("|")[0].slice(0, 8), cf.asn || "", String(cf.asOrganization || "").replace(/\|/g, " ").slice(0, 26), mark].join("|");
}
function group(ip) {
  if (!ip.includes(":")) return ip;
  const [a, z] = ip.toLowerCase().split("::"), l = a ? a.split(":") : [], r = z ? z.split(":") : [];
  const all = z === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
