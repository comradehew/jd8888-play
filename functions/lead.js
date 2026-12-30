const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept" };
export const onRequestOptions = () => new Response(null, { headers: cors });
export async function onRequestPost({ request, env }) {
  if (Number(request.headers.get("Content-Length")) > 8192) return new Response("too big", { status: 413, headers: cors });
  let b = {};
  try { b = await request.json(); } catch (e) { return new Response("bad", { status: 400, headers: cors }); }
  const s = (v, n) => String(v || "").slice(0, n);
  const phone = s(b.phone, 20);
  if (!/^\+2567\d{8}$/.test(phone)) return new Response("bad phone", { status: 400, headers: cors });
  /* Flood guard: past 5 entries of one number in a day, or 200 numbers in an hour, nothing more is stored.
     Real traffic is far below both. A database hiccup never turns a real number away. */
  try {
    const now = Date.now(), ago = (h) => new Date(now - h * 3600e3).toISOString();
    const n = await env.DB.prepare("SELECT SUM(phone = ?1) AS same, SUM(created > ?2) AS hour FROM leads WHERE created > ?3").bind(phone, ago(1), ago(24)).first();
    if (n && n.same >= 5) return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
    if (n && n.hour >= 200) return new Response("busy", { status: 429, headers: cors });
  } catch (e) {}
  /* lid is the phone's own id for this number: sent again after a dropped network, it is stored once. */
  await env.DB.prepare("INSERT OR IGNORE INTO leads (created, name, phone, deposit, qualifies, source, campaign, ad, zone, subzone, site, click_id, page, country, lid, card, page_v, secs, conn, consent) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), s(b.name, 80), phone, s(b.deposit, 20), s(b.qualifies_150, 4), s(b.source, 40), s(b.campaign, 40), s(b.ad, 40), s(b.zone, 40), s(b.subzone, 40), s(b.site, 40), s(b.click_id, 200), s(b.page, 60), s(request.cf && request.cf.country, 4), s(b.lid, 30) || null, s(b.card, 10), s(b.page_v, 10), s(b.secs, 10), s(b.conn, 20), s(b.consent, 120)).run();
  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
}
