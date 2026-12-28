/* The casino's own register form, opened on this page and loading while the visitor still reads.
   It is the real form in a frame: this page can't see or store anything typed in it.
   After the press, a card asks for a WhatsApp number. A number goes straight on to the form.
   Skip asks once more, with a full-size skip beside the number box. That skip goes to the form.
   Counted in hits as kind "form", each with the seconds since the press:
   up (form loaded), open (form on screen: how), ask, type, bad, gave, kept or lost, skip, in, shut, full.
   The three cards are wait (first), sure (after Skip) and left (after closing without an answer). */
(function () {
  "use strict";
  var C = window.JD_CONFIG || {}, JOIN = C.join, WAIT = 3000;
  if (!JOIN || !window.history || !history.pushState || !window.URLSearchParams) return;
  var d = {};
  try { d = JSON.parse(sessionStorage.getItem("jdb") || "{}") || {}; } catch (e) {}
  var URL_ = JOIN + (JOIN.indexOf("?") < 0 ? "?" : "&") + "src=bonus-in" + (d.b ? "-" + encodeURIComponent(d.b) : "");
  var net = navigator.connection || {}, thin = net.saveData || /2g/.test(net.effectiveType || "");
  var box, frame, open = false, loaded = false, t0 = 0, touched = false, slow = 0, asking = false, asked = false, page = document.documentElement, gave = false, left = false, sheet, typed = {};
  var SMALL = "JD8888 will WhatsApp you. STOP ends it. 25+";

  function send(val) {
    var p = { kind: "form", page: location.pathname, zone: d.z || "", subzone: d.sz || "", ad: d.b || "", zone_type: d.s || "", click_id: d.pa || "", src: ((C.v || "") + "|" + val).slice(0, 60), campaign: d.c || "", source: d.src || d.utm_source || (d.pa ? "propellerads" : "direct") };
    var body = JSON.stringify(p);
    try { if (navigator.sendBeacon && navigator.sendBeacon(C.hits, new Blob([body], { type: "application/json" }))) return; } catch (e) {}
    try { fetch(C.hits, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: body }); } catch (e) {}
  }
  function secs() { return ((Date.now() - t0) / 1000).toFixed(1); }

  var css = document.createElement("style");
  css.textContent = "#jf{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:#0E0628;visibility:hidden}#jf.on{visibility:visible}" +
    "#jf .jb{flex:none;display:flex;align-items:center;gap:10px;height:56px;padding:0 6px 0 16px;background:#1E0B4B}#jf .jb b{font-weight:800;font-size:19px}#jf .jb b i{font-style:normal;color:#FFCF33}#jf .jb span{flex:1;font-size:14px;color:#E6DEFF;white-space:nowrap}#jf .jb small{font-size:13px;font-weight:800;color:#C9BEEA}" +
    "#jf button{width:48px;height:48px;border:0;background:none;color:#fff;font-size:26px;line-height:1;cursor:pointer}" +
    "#jf .jw{position:relative;flex:1}#jf iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#0E0628}" +
    "#jf .jl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 28px;text-align:center;background:linear-gradient(180deg,#24105A,#0E0628)}#jf.up .jl{display:none}" +
    "#jf .jr{width:220px;height:8px;margin:26px 0 0;border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden}#jf .jr u{display:block;width:100%;height:100%;border-radius:99px;background:#FFCF33;transform:translateX(-96%)}#jf.on .jr u{animation:jf 18s cubic-bezier(.1,.7,.3,1) forwards}@keyframes jf{to{transform:translateX(-8%)}}" +
    "#jf .fp{display:none;color:#FFCF33;font-weight:800;font-size:17px}#jf.slow .fp{display:block}html.jo,html.jo body{overflow:hidden}" +
    ".jh{width:100%;max-width:360px;margin:0 auto;text-align:left;font:400 16px/1.45 Archivo,system-ui,sans-serif;color:#E6DEFF}.jh h2{margin:0;font-weight:800;font-size:min(25px,6.8vw);line-height:1.12;letter-spacing:-.01em;color:#fff}.jh p{margin:10px 0 0;font-size:18px;line-height:1.4;color:#E6DEFF}" +
    ".jh label{display:flex;align-items:center;margin-top:18px;height:58px;border-radius:16px;background:#fff;color:#1E0B4B;overflow:hidden}.jh label span{flex:none;padding:0 4px 0 16px;font-weight:800;font-size:19px}.jh input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:#1E0B4B;font:800 19px Archivo,system-ui,sans-serif;padding:0 12px 0 4px}.jh input::placeholder{color:#8D83AB;font-weight:400}.jh label.bad{box-shadow:0 0 0 3px #FF6B6B}" +
    "#jf .jh button,#js .jh button{display:block;width:100%;height:auto;min-height:58px;margin-top:12px;border:0;border-radius:999px;background:linear-gradient(180deg,#FFE066,#FFC21A 55%,#F29B0A);color:#2B1400;font:800 20px Archivo,system-ui,sans-serif;cursor:pointer}#jf .jh button.no,#js .jh button.no{min-height:48px;margin-top:6px;background:none;color:#fff;font-weight:600;font-size:16px;text-decoration:underline}.jh small{display:block;margin-top:8px;font-size:13px;line-height:1.4;color:#C9BEEA}" +
    "#jf .jh.s button.no{min-height:58px;margin-top:12px;border:2px solid #fff;font-weight:800;font-size:19px;text-decoration:none}#jf.s2 .jt{display:none}#jf.q .fp{display:none}#jf .jt b.v{margin-bottom:6px;font-weight:800;font-size:22px;color:#fff}" +
    "#jf .jl{justify-content:flex-start;padding:26px 22px 16px;overflow:auto}#jf .jt{width:100%;max-width:360px;margin:0 auto 26px;text-align:left}#jf .jt b{display:block;font-weight:600;font-size:15px;color:#E6DEFF}#jf .jr{width:100%;margin-top:10px}#jf .fp{margin-top:14px}" +
    "#js{position:fixed;left:0;right:0;bottom:0;z-index:60;padding:26px 22px 22px;border-radius:26px 26px 0 0;background:linear-gradient(180deg,#2C1470,#160639);box-shadow:0 -20px 60px rgba(0,0,0,.6)}";

  function build() {
    if (box) return;
    document.head.appendChild(css);
    box = document.createElement("div"); box.id = "jf"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Register"); box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<div class="jb"><b>JD<i>8888</i></b><span>5K free to play</span><small>25+</small><button type="button" aria-label="Close">×</button></div><div class="jw"><div class="jl"><div class="jt"><b class="o">Your form is opening…</b><div class="jr"><u></u></div><a class="fp">Open it on a full page</a></div></div></div>';
    frame = document.createElement("iframe");
    frame.title = "JD8888 register"; frame.allow = "autoplay; fullscreen; clipboard-write; payment";
    frame.addEventListener("load", function () { if (loaded) return; loaded = true; if (open) up(); });
    box.querySelector(".jw").insertBefore(frame, box.querySelector(".jl"));
    frame.src = URL_; /* set before it joins the page, or the empty frame counts as loaded */
    document.body.appendChild(box);
    box.querySelector(".jb button").addEventListener("click", function () { history.back(); });
    box.querySelector(".fp").href = URL_;
    box.querySelector(".fp").addEventListener("click", function () { send("full|" + secs()); });
  }
  /* The form never opens over a card: only a number or the second Skip lets it through. */
  function up() {
    clearTimeout(slow); box.classList.remove("slow"); send("up|" + secs());
    if (asking) { box.querySelector(".jt b.o").textContent = "Your form is ready."; box.querySelector(".jr").style.display = "none"; }
    else reveal("load");
  }
  function reveal(how) { if (!box.classList.contains("up")) { box.classList.add("up"); send("open|" + secs() + "|" + how); } }
  function hideCard() { var h = box.querySelector(".jh"); if (h) h.remove(); box.classList.remove("q", "s2"); }
  function through(how) { asking = false; hideCard(); if (loaded) reveal(how); }

  /* A number is kept on the phone until the server says it is saved, and sent again if the network drops. */
  var Q = "jdl", safe = {};
  function queue() { try { return JSON.parse(localStorage.getItem(Q) || "[]") || []; } catch (e) { return []; } }
  function store(l) { try { if (l.length) localStorage.setItem(Q, JSON.stringify(l)); else localStorage.removeItem(Q); } catch (e) {} }
  function drop(id) { store(queue().filter(function (x) { return x.lid !== id; })); }
  function push(lead, n) {
    if (safe[lead.lid]) return;
    var t = setTimeout(again, 12000), over = false;
    function again() { if (over) return; over = true; clearTimeout(t); if (n < 4) setTimeout(function () { push(lead, n + 1); }, [1500, 5000, 15000, 40000][n]); else send("lost|" + n); }
    fetch("/lead", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) }).then(function (r) {
      if (r.ok || r.status === 400) { clearTimeout(t); drop(lead.lid); if (safe[lead.lid]) return; safe[lead.lid] = 1; if (!over) over = true; send((r.ok ? "kept|" : "lost|") + n); } else again();
    }).catch(again);
  }
  function keep(lead) { var l = queue(); l.push(lead); store(l.slice(-3)); push(lead, 0); }
  queue().forEach(function (x) { push(x, 0); });
  window.addEventListener("online", function () { queue().forEach(function (x) { push(x, 3); }); });

  /* The words follow the page the visitor landed on: Rocket, slots, the casino, or the 5K page. */
  var K = (window.JDP || {}).k || "5k";
  var P = {
    rk: ["Your Rocket is fuelling up.", "Rocket tips", "Your Rocket is still here."],
    sl: ["Your slots are loading.", "Slot tips", "Your slots are still warm."],
    ph: ["Your table is warming up.", "Table tips", "Your table is still warm."],
    "5k": ["Your table is warming up.", "Game tips", "Your table is still warm."]
  }[K];
  var WORDS = {
    wait: [P[0], P[1] + ", tournaments, gifts.<br>Your VIP manager on WhatsApp.", "Skip"],
    sure: ["You sure? You'll miss:", "🎯 " + P[1] + " as you play<br>🏆 Tournaments before they start<br>🎁 Gifts as they drop", "Skip, take me to sign up"],
    left: [P[2], P[1] + ", tournaments, gifts.<br>Your VIP manager on WhatsApp.", "No thanks"]
  };
  function card(into, kind) {
    var w = WORDS[kind], h = document.createElement("form");
    h.className = "jh" + (kind === "sure" ? " s" : ""); h.noValidate = true;
    h.innerHTML = "<h2>" + w[0] + "</h2><p>" + w[1] + '</p><label><span>+256</span><input type="tel" inputmode="tel" autocomplete="tel-national" placeholder="WhatsApp number" aria-label="Your WhatsApp number"></label><button type="submit">Join the VIP line</button><button type="button" class="no">' + w[2] + "</button><small>" + SMALL + "</small>";
    var i = h.querySelector("input");
    i.addEventListener("input", function () { h.querySelector("label").classList.remove("bad"); if (!typed[kind]) { typed[kind] = 1; send("type|" + kind + "|" + secs()); } });
    h.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = i.value.replace(/[^0-9]/g, "").replace(/^(256|0)/, "");
      if (!/^7[0-9]{8}$/.test(m)) { h.querySelector("label").classList.add("bad"); send("bad|" + kind + "|" + m.length); i.focus(); return; }
      gave = true; send("gave|" + kind + "|" + secs()); i.blur();
      keep({ lid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: "", phone: "+256" + m, deposit: kind + "-" + K, card: kind, page_v: C.v || K, secs: secs(), conn: [net.effectiveType || "", net.downlink == null ? "" : net.downlink].join(" ").trim(), consent: SMALL, source: d.src || d.utm_source || "direct", campaign: d.c || "", ad: d.b || "", zone: d.z || "", subzone: d.sz || "", site: d.s || "", click_id: d.pa || "", page: location.pathname });
      box.querySelector(".jb span").textContent = "You're on the VIP line ✓";
      var v = document.createElement("b"); v.className = "v"; v.textContent = "You're on the VIP line ✓"; box.querySelector(".jt").insertBefore(v, box.querySelector(".jt b"));
      if (kind === "left") { sheet.remove(); enter(); } else through("gave");
    });
    h.querySelector(".no").addEventListener("click", function () {
      send("skip|" + kind + "|" + secs());
      if (kind === "wait") { h.remove(); ask("sure"); } else if (kind === "sure") through("skip"); else sheet.remove();
    });
    into.appendChild(h);
    return h;
  }
  function ask(kind) {
    asking = true; box.classList.add("q"); box.classList.toggle("s2", kind === "sure");
    var h = card(box.querySelector(".jl"), kind);
    box.querySelector(".jl").scrollTop = 0; send("ask|" + kind);
  }
  function show(ev) {
    if (ev.metaKey || ev.ctrlKey || ev.button) return;
    ev.preventDefault();
    enter();
  }
  function enter() {
    if (open) return;
    build(); open = true; t0 = Date.now(); touched = false;
    try { history.pushState({ jf: 1 }, ""); } catch (e) {}
    box.setAttribute("aria-hidden", "false"); box.classList.add("on"); page.classList.add("jo");
    if (!asked && !gave) { asked = true; ask("wait"); }
    slow = setTimeout(function () { if (!loaded) box.classList.add("slow"); }, 15000);
    if (loaded) up();
  }
  function shut() {
    if (!open) return;
    open = false; clearTimeout(slow); if (sheet) sheet.remove(); var unanswered = asking; if (asking) { asking = false; hideCard(); }
    box.setAttribute("aria-hidden", "true"); box.classList.remove("on"); page.classList.remove("jo");
    send("shut|" + secs() + (touched ? "|in" : box.classList.contains("up") ? "|form" : "|wait"));
    /* The page puts its buttons back and s.js logs "back" with the seconds, as after the old way out. */
    window.dispatchEvent(new Event("pageshow"));
    if (unanswered && !left) { left = true; sheet = document.createElement("div"); sheet.id = "js"; card(sheet, "left"); document.body.appendChild(sheet); send("ask|left"); }
  }
  window.addEventListener("popstate", shut);
  window.addEventListener("blur", function () {
    setTimeout(function () { if (open && !touched && document.activeElement === frame) { touched = true; send("in|" + secs()); } }, 0);
  });
  document.querySelectorAll("a[data-src]").forEach(function (a) {
    a.addEventListener("click", show);
    a.addEventListener("pointerdown", build);
  });
  var seen = 0, last = Date.now();
  var tick = setInterval(function () {
    var n = Date.now();
    if (document.visibilityState !== "hidden") seen += n - last;
    last = n;
    if (seen >= WAIT) { clearInterval(tick); if (!thin) build(); }
  }, 250);
})();
