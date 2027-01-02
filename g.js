/* Saves visitors into two PropellerAds groups, so a follow-up ad can reach them: "view" (opened the page) and "touch"
   (touched the casino's form; on /back/, pressed Sign up). Paste the address inside each PropellerAds code between the quotes:
   type "img" for an <img src="..."> code, "script" for a <script src="..."> code. An empty slot does nothing.
   Runs after the page has loaded, once per group per visit, never for selftest. It reports no conversion. */
(function () {
  "use strict";
  var SLOTS = { view: { type: "img", url: "" }, touch: { type: "img", url: "" } };
  var d = {}, live = location.hostname === "jd8888ug.pages.dev", dry = false;
  try { d = JSON.parse(sessionStorage.getItem("jdb") || "{}") || {}; } catch (e) {}
  if (!live || d.src === "selftest" || /[?&]src=selftest\b/.test(location.search)) {
    /* On a preview, ?groups=img or ?groups=script calls our own robots.txt in place of PropellerAds, to test the slots,
       and counts each call in hits as kind "step", src g|view or g|touch, source selftest. */
    dry = !live && (location.search.match(/[?&]groups=(img|script)\b/) || [])[1];
    if (!dry) return;
    SLOTS = { view: { type: dry, url: "/robots.txt?group=view" }, touch: { type: dry, url: "/robots.txt?group=touch" } };
  }
  function save(g) {
    var s = SLOTS[g], k = "jdg-" + g;
    if (!s || !s.url) return;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) { if (save[g]) return; save[g] = 1; }
    if (dry) navigator.sendBeacon("/hit", new Blob([JSON.stringify({ kind: "step", page: location.pathname, src: "g|" + g, source: "selftest" })], { type: "application/json" }));
    if (s.type === "script") { var t = document.createElement("script"); t.async = true; t.src = s.url; document.head.appendChild(t); return; }
    /* keepalive lets it finish when the press opens the casino's page. */
    try { fetch(s.url, { mode: "no-cors", credentials: "include", keepalive: true }).catch(function () {}); } catch (e) { new Image().src = s.url; }
  }
  var q = window.JDG || [];
  window.JDG = { push: save };
  q.forEach(save);
  function view() { if (document.visibilityState === "hidden") return; document.removeEventListener("visibilitychange", view); setTimeout(function () { save("view"); }, 0); }
  function ready() { document.addEventListener("visibilitychange", view); view(); }
  if (document.readyState === "complete") ready(); else window.addEventListener("load", ready);
})();
