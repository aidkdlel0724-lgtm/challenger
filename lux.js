(function () {
  "use strict";
  var doc = document;
  var host = doc.querySelector(".hero") || doc.querySelector("[data-lx-tiles]");
  if (!host) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var box = doc.createElement("div");
  box.className = "lx-tiles";
  box.setAttribute("aria-hidden", "true");
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  host.insertBefore(box, host.firstChild);

  var T = 84;
  var seed = 20261223;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  function lay() {
    var W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    box.style.setProperty("--t", T + "px");
    while (box.firstChild) box.removeChild(box.firstChild);
    seed = 20261223;
    var x0 = (W / 2 - T / 2) % T; if (x0 > 0) x0 -= T;
    var cols = Math.ceil((W - x0) / T), rows = Math.ceil(H / T);
    var want = Math.max(10, Math.round(cols * rows * 0.085));
    var used = {};
    for (var n = 0, guard = 0; n < want && guard < want * 12; guard++) {
      var c = Math.floor(rnd() * cols), r = Math.floor(rnd() * Math.min(rows, 9));

      var cx = (x0 + c * T + T / 2) / W;
      if (cx > 0.24 && cx < 0.76 && r >= 1 && r <= 6) continue;
      var key = c + ":" + r; if (used[key]) continue; used[key] = 1;
      var t = doc.createElement("i");
      if (n % 7 === 3) t.className = "a";
      t.style.left = (x0 + c * T + 1) + "px";
      t.style.top = (r * T + 1) + "px";
      t.style.setProperty("--d", (9 + rnd() * 9).toFixed(1) + "s");
      t.style.setProperty("--w", (-rnd() * 18).toFixed(1) + "s");
      if (still) { t.style.animation = "none"; t.style.opacity = (0.35 + rnd() * 0.5).toFixed(2); }
      box.appendChild(t);
      n++;
    }
  }

  lay();
  var tm;
  window.addEventListener("resize", function () { clearTimeout(tm); tm = setTimeout(lay, 180); });
})();
