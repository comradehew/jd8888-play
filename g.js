/* Saves visitors into two PropellerAds groups, so a follow-up ad can reach them:
   view (opened the page): audience Visit 185963.
   touch (touched the casino's form; on /back/, pressed Sign up): audience Purchase 185965. They are not buyers.
   PropellerAds' own code only loads this picture, so the picture is loaded directly and no outside script runs here.
   Runs after the page has loaded and is on screen, once per group per visit, never for selftest. It reports no conversion. */
(function () {
  "use strict";
  var IDS = { view: "4c6f271f284a4f2f237f81a6d08d177fdcbba7f2ee1b8f0b22adca666c260e87", touch: "8b5c7bc2bfe2e6cfcd4dfb878abd0fffcaba15c221c2f31d37c06bfb91b5a612" };
  var d = {}, live = location.hostname === "jd8888ug.pages.dev", dry = false;
  try { d = JSON.parse(sessionStorage.getItem("jdb") || "{}") || {}; } catch (e) {}
  if (!live || d.src === "selftest" || /[?&]src=selftest\b/.test(location.search)) {
    /* On a preview, ?groups=test calls our own robots.txt in place of PropellerAds
       and counts each call in hits as kind "step", src g|view or g|touch, source selftest. */
    dry = !live && /[?&]groups=test\b/.test(location.search);
    if (!dry) return;
  }
  var done = {};
  function save(g) {
    var k = "jdg-" + g, url = dry ? "/robots.txt?group=" + g : "https://my.rtmark.net/img.gif?f=sync&partner=" + IDS[g] + "&ttl=&rurl=" + encodeURIComponent(location.href);
    if (!IDS[g] || done[g]) return;
    done[g] = 1;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) {}
    if (dry) navigator.sendBeacon("/hit", new Blob([JSON.stringify({ kind: "step", page: location.pathname, src: "g|" + g, source: "selftest" })], { type: "application/json" }));
    /* On /back/ the press opens the casino's page at once: keepalive lets the call finish. */
    if (g === "touch" && /^\/back\b/.test(location.pathname) && window.fetch) fetch(url, { mode: "no-cors", credentials: "include", keepalive: true }).catch(function () {});
    else new Image().src = url;
  }
  var q = window.JDG || [];
  window.JDG = { push: save };
  q.forEach(save);
  function view() { if (document.visibilityState === "hidden") return; document.removeEventListener("visibilitychange", view); save("view"); }
  function ready() { document.addEventListener("visibilitychange", view); setTimeout(view, 0); }
  if (document.readyState === "complete") ready(); else window.addEventListener("load", ready);
})();
