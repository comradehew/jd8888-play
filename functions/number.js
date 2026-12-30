/* Stores a name and a Ugandan mobile number from /join/ and /play/ in the table phone_list.
   Nothing here holds the visitor up or turns one away: every number is kept, with what is known about it.
   chk: ok (Cloudflare's hidden check passed), failed (it said bot), unchecked (no answer, or none in time).
   trap: 1 when the box people can't see was filled in. Count a number as real only when chk = 'ok' AND trap = 0.
   Every address except the live one stores source 'selftest'. */
const LIVE = "jd8888ug.pages.dev";
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
export async function onRequestPost({ request, env, waitUntil }) {
  if (Number(request.headers.get("Content-Length")) > 8192) return json({ ok: false }, 413);
  let b = {};
  try { b = (await request.json()) || {}; } catch (e) { return json({ ok: false }, 400); }
  const s = (v, n) => String(v || "").slice(0, n), num = (v) => (Number.isFinite(+v) ? +v : null);
  const lid = s(b.lid, 30), phone = s(b.phone, 20), name = s(b.name, 80).trim();
  if (!lid || !name || !/^\+2567\d{8}$/.test(phone)) return json({ ok: false }, 400);
  const host = new URL(request.url).hostname, test = host !== LIVE, source = test ? "selftest" : s(b.source, 40);
  const cf = request.cf || {}, cid = s(b.click_id, 200), page = s(b.page, 60), err = s(b.err, 20), now = Date.now();

  const have = await env.DB.prepare("SELECT chk FROM phone_list WHERE lid = ?").bind(lid).first();
  if (!have) {
    /* Flood guard: past 5 entries of one number in a day, or 200 numbers in an hour, nothing more is stored. */
    const ago = (h) => new Date(now - h * 3600e3).toISOString();
    const n = await env.DB.prepare("SELECT SUM(phone = ?1 AND created > ?3 AND source <> 'selftest') AS same, SUM(created > ?2) AS hour, SUM(phone = ?1 AND source <> 'selftest') AS ever FROM phone_list WHERE created > ?3 OR phone = ?1").bind(phone, ago(1), ago(24)).first();
    if (!test && n && n.same >= 5) return json({ ok: true });
    if (n && n.hour >= 200) return json({ ok: false }, 429);
    await env.DB.prepare("INSERT OR IGNORE INTO phone_list (lid, created, page, page_v, name, phone, chk, chk_note, trap, seen_before, odd, how, secs_open, secs_typing, network, mark, country, conn, source, campaign, ad, zone, subzone, zone_type, click_id, consent) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(lid, new Date(now).toISOString(), page, s(b.page_v, 10), name, phone, "unchecked", "", b.trap ? 1 : 0, (n && n.ever) || 0, odd(phone.slice(4)), s(b.how, 40), num(b.secs_open), num(b.secs_typing), (cf.asn || "") + " " + s(cf.asOrganization, 40), await mark(request, env), s(cf.country, 4), s(b.conn, 20), source, s(b.campaign, 40), s(b.ad, 40), s(b.zone, 40), s(b.subzone, 40), s(b.zone_type, 20), cid, s(b.consent, 200)).run();
  }
  if (!have || have.chk !== "ok") {
    if (b.token) waitUntil(check(request, env, b, { lid, cid, page, source, test }));
    /* 300... and 600... are Cloudflare's codes for "looks like a bot". Any other code is the check not working. */
    else if (err) await env.DB.prepare("UPDATE phone_list SET chk = ?, chk_note = ? WHERE lid = ? AND chk <> 'ok'").bind(/^[36]00/.test(err) ? "failed" : "unchecked", err, lid).run();
  }
  return json({ ok: true });
}

async function check(request, env, b, x) {
  const set = (chk, note) => env.DB.prepare("UPDATE phone_list SET chk = ?, chk_note = ? WHERE lid = ? AND chk <> 'ok'").bind(chk, String(note).slice(0, 60), x.lid).run();
  /* Cloudflare's own test keys answer only away from the live address. */
  const dummy = x.test && b.mode === "pass" ? "1x0000000000000000000000000000000AA" : x.test && b.mode === "block" ? "2x0000000000000000000000000000000AA" : "";
  let r;
  try {
    const body = new URLSearchParams({ secret: dummy || env.TURNSTILE_SECRET || "", response: String(b.token).slice(0, 2048), remoteip: request.headers.get("CF-Connecting-IP") || "" });
    r = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) })).json();
  } catch (e) { return set("unchecked", "no answer"); }
  const codes = (r["error-codes"] || []).join(" ");
  if (!r.success) return set(/invalid-input-response/.test(codes) ? "failed" : "unchecked", codes || "refused");
  if (!dummy && !((r.hostname === LIVE || String(r.hostname).endsWith("." + LIVE)) && r.action === String(b.page_v))) return set("failed", "other page");
  const done = await set("ok", "");
  if (!done.meta.changes || !x.cid || x.source !== "propellerads") return;
  /* One checked number = one conversion in PropellerAds, once per ad visit. */
  const row = await env.DB.prepare("SELECT trap, campaign, zone, subzone, ad, zone_type, country FROM phone_list WHERE lid = ?").bind(x.lid).first();
  if (!row || row.trap) return;
  const seen = await env.DB.prepare("SELECT COUNT(*) AS n FROM hits WHERE kind = 'tap' AND click_id = ?").bind(x.cid).first();
  await env.DB.prepare("INSERT INTO hits (created, kind, page, zone, subzone, ad, zone_type, click_id, src, country, campaign, source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(new Date().toISOString(), "tap", x.page, row.zone, row.subzone, row.ad, row.zone_type, x.cid, "number-ok", row.country, row.campaign, x.source).run();
  if ((!seen || !seen.n) && env.PP_POSTBACK) await fetch(env.PP_POSTBACK + encodeURIComponent(x.cid)).catch(() => {});
}

/* A number that could be real but looks made up: one digit six times running, or seven digits counting up or down. */
function odd(n) {
  if (/(\d)\1{5}/.test(n)) return "same digit";
  for (let i = 0; i + 7 <= n.length; i++) { const p = n.slice(i, i + 7); if ("01234567890".includes(p) || "09876543210".includes(p)) return "counting"; }
  return "";
}

/* The same scrambled address mark as hit.js: a keyed hash, the address itself is never stored. */
async function mark(request, env) {
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (!ip || !env.HIT_KEY) return "";
    const enc = new TextEncoder(), key = await crypto.subtle.importKey("raw", enc.encode(env.HIT_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(group(ip))));
    return Array.from(sig.slice(0, 6), (x) => x.toString(16).padStart(2, "0")).join("");
  } catch (e) { return ""; }
}
function group(ip) {
  if (!ip.includes(":")) return ip;
  const [a, z] = ip.toLowerCase().split("::"), l = a ? a.split(":") : [], r = z ? z.split(":") : [];
  const all = z === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
