const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept" };
export const onRequestOptions = () => new Response(null, { headers: cors });
export async function onRequestPost({ request, env, waitUntil }) {
  let b = {};
  try { b = await request.json(); } catch (e) { return new Response("bad", { status: 400, headers: cors }); }
  const s = (v, n) => String(v || "").slice(0, n);
  const phone = s(b.phone, 20);
  if (!/^\+2567\d{8}$/.test(phone)) return new Response("bad phone", { status: 400, headers: cors });
  await env.DB.prepare("INSERT INTO leads (created, name, phone, deposit, qualifies, source, campaign, ad, zone, subzone, site, click_id, page, country) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), s(b.name, 80), phone, s(b.deposit, 20), s(b.qualifies_150, 4), s(b.source, 40), s(b.campaign, 40), s(b.ad, 40), s(b.zone, 40), s(b.subzone, 40), s(b.site, 40), s(b.click_id, 200), s(b.page, 60), s(request.cf && request.cf.country, 4)).run();
  const cid = s(b.click_id, 200);
  if (env.PP_POSTBACK && cid && s(b.source, 40) === "propellerads") waitUntil(fetch(env.PP_POSTBACK + encodeURIComponent(cid)).catch(() => {}));
  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
}
