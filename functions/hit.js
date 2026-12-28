const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept" };
export const onRequestOptions = () => new Response(null, { headers: cors });
export async function onRequestPost({ request, env, waitUntil }) {
  let b = {};
  try { b = await request.json(); } catch (e) { return new Response("bad", { status: 400, headers: cors }); }
  const s = (v, n) => String(v || "").slice(0, n);
  const kind = s(b.kind, 12);
  if (!/^(view|tap|step|env|alive|leave|back|form)$/.test(kind)) return new Response("bad", { status: 400, headers: cors });
  const cid = s(b.click_id, 200), source = s(b.source, 40);
  let firstTap = false;
  if (kind === "tap" && cid) {
    const seen = await env.DB.prepare("SELECT COUNT(*) AS n FROM hits WHERE kind = 'tap' AND click_id = ?").bind(cid).first();
    firstTap = !seen || !seen.n;
  }
  await env.DB.prepare("INSERT INTO hits (created, kind, page, zone, subzone, ad, zone_type, click_id, src, country, campaign, source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), kind, s(b.page, 60), s(b.zone, 40), s(b.subzone, 40), s(b.ad, 40), s(b.zone_type, 20), cid, s(b.src, 60), s(request.cf && request.cf.country, 4), s(b.campaign, 40), source).run();
  if (firstTap && env.PP_POSTBACK && source === "propellerads") waitUntil(fetch(env.PP_POSTBACK + encodeURIComponent(cid)).catch(() => {}));
  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
}
