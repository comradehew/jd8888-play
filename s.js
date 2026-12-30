/* Page signals for the JD8888 pages. Counts only: how long a visitor stays,
   whether someone who pressed a button comes back, and what connection they are on;
   on /start/ also a scrambled mark for the network address and the name of the site they came from.
   Nothing typed by the visitor is read or sent. Loaded with defer, after the page's own script. */
(function () {
  "use strict";
  var C = window.JD_CONFIG || {};
  if (!C.hits) return;
  var KEYS = ["src", "pa", "exo", "z", "sz", "c", "b", "s", "utm_source", "utm_medium", "utm_campaign", "utm_content"];
  var d = {};
  try { d = JSON.parse(sessionStorage.getItem("jdb") || "{}") || {}; } catch (e) { d = {}; }
  try {
    var q = new URLSearchParams(location.search);
    KEYS.forEach(function (k) { var v = q.get(k); if (v && !/[{}$]/.test(v)) d[k] = v.slice(0, 800); });
  } catch (e) {}
  var V = C.v || "";

  function send(kind, val) {
    var p = { kind: kind, page: location.pathname, zone: d.z || "", subzone: d.sz || "", ad: d.b || "", zone_type: d.s || "", click_id: d.pa || "", src: (V + "|" + val).slice(0, 60), campaign: d.c || "", source: d.src || d.utm_source || (d.pa ? "propellerads" : d.exo ? "exoclick" : "direct") };
    var body = JSON.stringify(p);
    try { if (navigator.sendBeacon && navigator.sendBeacon(C.hits, new Blob([body], { type: "application/json" }))) return; } catch (e) {}
    try { fetch(C.hits, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: body }); } catch (e) {}
  }

  /* 1. Connection and device class, once per page load. */
  (function () {
    var n = navigator, c = n.connection || n.mozConnection || n.webkitConnection || {}, t = {};
    try { t = performance.getEntriesByType("navigation")[0] || {}; } catch (e) {}
    send("env", [c.effectiveType || "", c.downlink == null ? "" : c.downlink, c.rtt == null ? "" : c.rtt, n.deviceMemory || "", (window.innerWidth || 0) + "x" + (window.innerHeight || 0), c.saveData ? 1 : 0, Math.round(t.responseStart || 0), Math.round(t.domInteractive || 0)].join("|"));
  })();

  /* On /start/ only: the network the visit came over (the server fills it in) and the site it came from, name only. */
  if (V === "go") {
    send("net", "");
    (function () {
      var h = "";
      try { h = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      send("ref", h.slice(0, 50) || "none");
    })();
  }

  /* 2. Still open at 3, 10 and 30 seconds of time on screen, 60 and 120 too on /start/, and the time on screen when they leave. */
  function now() { return window.performance && performance.now ? performance.now() : Date.now(); }
  var since = document.visibilityState === "hidden" ? 0 : now();
  var vis = 0, marks = V === "go" ? [3, 10, 30, 60, 120] : [3, 10, 30], timer = 0, leaves = 0;
  function seen() { return vis + (since ? now() - since : 0); }
  function tick() {
    if (timer) { clearTimeout(timer); timer = 0; }
    while (marks.length && seen() >= marks[0] * 1000) send("alive", String(marks.shift()));
    if (marks.length && since) timer = setTimeout(tick, 250);
  }
  function hide() {
    if (!since) return;
    vis += now() - since; since = 0;
    if (timer) { clearTimeout(timer); timer = 0; }
    if (leaves < 3) { leaves++; send("leave", (vis / 1000).toFixed(1)); }
  }

  /* 3. Someone pressed a button and is back on this page: how long they were away. */
  var PK = "jdp";
  document.querySelectorAll("a[data-src]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { sessionStorage.setItem(PK, JSON.stringify({ t: Date.now(), tag: a.getAttribute("data-src") || "" })); } catch (e) {}
    });
  });
  function back() {
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(PK) || "null"); if (p) sessionStorage.removeItem(PK); } catch (e) { p = null; }
    if (!p || !p.t) return;
    var away = (Date.now() - p.t) / 1000;
    if (away >= 0.3 && away <= 7200) send("back", away.toFixed(1) + "|" + String(p.tag || "").slice(0, 20));
  }
  function show() {
    if (!since) since = now();
    back();
    tick();
  }

  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") hide(); else show(); });
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", function () { if (document.visibilityState !== "hidden") show(); });
  if (since) tick();
})();
