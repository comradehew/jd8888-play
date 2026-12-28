const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept" };
export const onRequestOptions = () => new Response(null, { headers: cors });
export async function onRequestPost({ request, env }) {
  let b = {};
  try { b = await request.json(); } catch (e) { return new Response("bad", { status: 400, headers: cors }); }
  const s = (v, n) => String(v || "").slice(0, n);
  const phone = s(b.phone, 20);
  if (!/^\+2567\d{8}$/.test(phone)) return new Response("bad phone", { status: 400, headers: cors });
  /* lid is the phone's own id for this number: sent again after a dropped network, it is stored once. */
  await env.DB.prepare("INSERT OR IGNORE INTO leads (created, name, phone, deposit, qualifies, source, campaign, ad, zone, subzone, site, click_id, page, country, lid, card, page_v, secs, conn, consent) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), s(b.name, 80), phone, s(b.deposit, 20), s(b.qualifies_150, 4), s(b.source, 40), s(b.campaign, 40), s(b.ad, 40), s(b.zone, 40), s(b.subzone, 40), s(b.site, 40), s(b.click_id, 200), s(b.page, 60), s(request.cf && request.cf.country, 4), s(b.lid, 30) || null, s(b.card, 10), s(b.page_v, 10), s(b.secs, 10), s(b.conn, 20), s(b.consent, 120)).run();
  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
}
