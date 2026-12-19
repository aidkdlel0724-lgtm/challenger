/* 룰로그 공용 모션 층 (12-19 9차) — 네 화면이 같이 쓴다. 자료 · 숫자는 건드리지 않고 움직임만 얹는다.
   · 3D 앙상블 코어(첫 화면 히어로): 전략 점들이 세 겹 궤도로 돌고, 신호가 가운데 한 계좌로 모인다. canvas 2D 원근 투영.
   · 누운 현황판: 스크롤하면 일어서고, 마우스를 올리면 바로 선다(차트 눈금이 어긋나지 않게).
   · 카드 기울기 + 테두리 스포트라이트 · 3D 등장 · 진행 막대 · 곡선 그리기 · 새 줄 반짝임.
   · 움직임 줄이기(prefers-reduced-motion)를 켠 기기에서는 정지 화면 한 장만 그린다. */
(function(){
"use strict";
if (window.__RL_FX) return; window.__RL_FX = 1;
var doc = document, root = doc.documentElement;
var RM = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
var FINE = window.matchMedia ? matchMedia("(hover:hover) and (pointer:fine)").matches : true;
root.classList.add("fx");
function $(s, p){ return (p || doc).querySelector(s); }
function $$(s, p){ return [].slice.call((p || doc).querySelectorAll(s)); }
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }

/* ───────── 진행 막대 + 스크롤 값 ───────── */
var bar = doc.createElement("div"); bar.id = "fxBar"; bar.setAttribute("aria-hidden", "true"); doc.body.appendChild(bar);
var sY = 0, ticking = false, onScrollFns = [];
function scrollTick(){
  ticking = false; sY = window.pageYOffset || 0;
  var max = Math.max(1, root.scrollHeight - window.innerHeight);
  bar.style.transform = "scaleX(" + clamp(sY / max, 0, 1).toFixed(4) + ")";
  for (var i = 0; i < onScrollFns.length; i++) onScrollFns[i](sY);
}
window.addEventListener("scroll", function(){ if (!ticking){ ticking = true; requestAnimationFrame(scrollTick); } }, {passive: true});
window.addEventListener("resize", function(){ if (!ticking){ ticking = true; requestAnimationFrame(scrollTick); } });

/* ───────── 등장(첫 화면은 원래 .rv가 한다 · 다른 화면은 섹션 단위로) ───────── */
(function(){
  if ($(".rv")){   /* 첫 화면: 같은 줄에 선 카드들이 차례로 올라오게 지연만 얹는다 */
    $$(".rv").forEach(function(el){
      var sib = el.parentNode ? [].filter.call(el.parentNode.children, function(c){ return c.classList && c.classList.contains("rv"); }) : [];
      var i = sib.indexOf(el);
      if (i > 0 && i < 8) el.style.transitionDelay = (i * 70) + "ms";
    });
    return;
  }
  var els = $$("section.sec");
  if (!els.length || RM) return;
  var vh = window.innerHeight;
  els.forEach(function(el){ if (el.getBoundingClientRect().top > vh * 0.9) el.classList.add("fx-rv"); });
  var hid = $$(".fx-rv");
  function show(el){ el.classList.add("in"); }
  if (!("IntersectionObserver" in window)){ hid.forEach(show); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ show(e.target); io.unobserve(e.target); } });
  }, {rootMargin: "0px 0px -8% 0px", threshold: 0});
  hid.forEach(function(el){ io.observe(el); });
  /* 보험: 주소에 #칸이 붙어 바로 뛰어들거나 관찰이 안 먹어도 가려진 채 남지 않게 */
  function sweep(){ var h = window.innerHeight; $$(".fx-rv:not(.in)").forEach(function(el){ if (el.getBoundingClientRect().top < h) show(el); }); }
  window.addEventListener("hashchange", function(){ setTimeout(sweep, 60); });
  onScrollFns.push(sweep);
  setTimeout(sweep, 400);
})();

/* ───────── 카드 기울기 + 스포트라이트 ───────── */
(function(){
  if (!FINE || RM) return;
  var SEL = ".prod,.plan,.step,.mo,.sm-c,.d3,.dd-b,.be-g,.who-img,.kpi,.card,.tm,.upc,.mini,.sx-c,.tc,.pz,.bg,.rk,.rd,.rec-more>summary,details.cal-d>summary,.hitem,.custom,.st-acc,.dayx";
  var spot = doc.createElement("div"); spot.id = "fxSpot"; spot.setAttribute("aria-hidden", "true"); doc.body.appendChild(spot);
  var cur = null, raf = 0, px = 0, py = 0, tiltOn = false;
  function leave(){
    if (!cur) return;
    var el = cur; cur = null; spot.classList.remove("on");
    if (tiltOn){
      el.style.transition = "transform .6s cubic-bezier(.16,1,.3,1)"; el.style.transform = "";
      setTimeout(function(){ if (cur !== el){ el.style.transition = ""; el.classList.remove("fx-tilt"); } }, 620);
    }
  }
  function frame(){
    raf = 0; if (!cur) return;
    var r = cur.getBoundingClientRect();
    if (r.width < 40 || r.bottom < 0 || r.top > window.innerHeight){ leave(); return; }
    var x = clamp((px - r.left) / r.width, 0, 1), y = clamp((py - r.top) / r.height, 0, 1);
    var cs = getComputedStyle(cur);
    spot.style.transform = "translate(" + r.left.toFixed(1) + "px," + r.top.toFixed(1) + "px)";
    spot.style.width = r.width.toFixed(1) + "px"; spot.style.height = r.height.toFixed(1) + "px";
    spot.style.borderRadius = cs.borderTopLeftRadius || "16px";
    spot.style.setProperty("--x", (x * 100).toFixed(1) + "%"); spot.style.setProperty("--y", (y * 100).toFixed(1) + "%");
    spot.classList.add("on");
    if (tiltOn){
      var k = r.width > 420 ? 2.2 : 4;   /* 큰 카드는 덜 기운다 */
      cur.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * k).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * k).toFixed(2) + "deg) translateZ(0)";
    }
  }
  doc.addEventListener("pointermove", function(e){
    if (e.pointerType && e.pointerType !== "mouse") return;
    px = e.clientX; py = e.clientY;
    var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (t && t.closest(".hx .shot")) t = null;            /* 히어로 현황판 안은 따로 다룬다 */
    if (t !== cur){
      leave(); cur = t;
      if (cur){
        var r = cur.getBoundingClientRect();
        tiltOn = r.width <= 660 && r.height <= 560 && !cur.matches(".card,.rd,.dayx,.custom,summary");
        if (tiltOn){ cur.classList.add("fx-tilt"); cur.style.transition = "transform .14s ease-out"; }
      }
    }
    if (cur && !raf) raf = requestAnimationFrame(frame);
  }, {passive: true});
  doc.addEventListener("pointerleave", leave);
  window.addEventListener("scroll", function(){ if (cur) leave(); }, {passive: true});
  window.addEventListener("blur", leave);
})();

/* ───────── 히어로: 누운 현황판 ───────── */
(function(){
  var shot = $(".hx .shot"); if (!shot || RM || window.innerWidth < 900) return;
  var gl = doc.createElement("span"); gl.className = "fx-glare"; gl.setAttribute("aria-hidden", "true"); shot.appendChild(gl);
  var hover = false, mx = 0.5, base = 0;
  function apply(){
    var p = clamp(sY / 460, 0, 1), e = 1 - Math.pow(1 - p, 3);
    base = hover ? 0 : 15 * (1 - e);
    shot.style.setProperty("--rx", base.toFixed(2) + "deg");
    shot.style.setProperty("--ry", (hover ? 0 : (mx - 0.5) * 3.2 * (1 - e * 0.6)).toFixed(2) + "deg");
    shot.style.setProperty("--sc", (hover ? 1 : 0.945 + 0.055 * e).toFixed(4));
    shot.style.setProperty("--gl", hover ? "1" : (0.9 * (1 - e)).toFixed(2));
    shot.style.setProperty("--gx", (30 + mx * 40).toFixed(1) + "%");
  }
  onScrollFns.push(apply);
  shot.addEventListener("pointerenter", function(){ hover = true; apply(); });
  shot.addEventListener("pointerleave", function(){ hover = false; apply(); });
  var hero = $(".hero.hx");
  if (hero && FINE) hero.addEventListener("pointermove", function(e){ mx = clamp(e.clientX / window.innerWidth, 0, 1); if (!ticking){ ticking = true; requestAnimationFrame(scrollTick); } }, {passive: true});
  apply();
})();

/* ───────── 히어로: 바닥 격자 + 3D 앙상블 코어 ───────── */
(function(){
  var hero = $(".hero.hx"); if (!hero) return;
  if (window.innerWidth >= 900){
    var fl = doc.createElement("div"); fl.className = "fx-floor"; fl.setAttribute("aria-hidden", "true"); fl.innerHTML = "<i></i>"; hero.appendChild(fl);
  }
  var cv = doc.createElement("canvas"); cv.id = "fxCore"; cv.setAttribute("aria-hidden", "true"); hero.insertBefore(cv, hero.firstChild);
  var ctx = cv.getContext && cv.getContext("2d"); if (!ctx) return;
  var D = window.SITE_DATA || {}, NM = window.RL_NM || {};
  var teams = ((D.static && D.static.teams) || []).slice(0, 27);
  var N = 27, W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0;
  var RING = [{r: 0.60, t: 0.26, roll: -0.16, w: 0.085}, {r: 0.80, t: 0.31, roll: 0.10, w: -0.06}, {r: 1.0, t: 0.35, roll: -0.04, w: 0.045}];
  var nodes = [];
  for (var i = 0; i < N; i++){
    var tm = teams[i] || {}, side = tm.side || "";
    nodes.push({ring: i % 3, a: (Math.floor(i / 3) / 9) * Math.PI * 2 + (i % 3) * 0.41,
      col: side.indexOf("롱") >= 0 ? [14, 203, 129] : side.indexOf("숏") >= 0 ? [110, 152, 255] : [200, 214, 255],
      name: tm.name ? (NM[tm.name] || tm.name) : "", hot: 0, sx: 0, sy: 0, sz: 0, k: 1});
  }
  var pulses = [], ripples = [], coreGlow = 0, tNow = 0, last = 0, nextPulse = 0.6;
  var mxT = 0, myT = 0, mxS = 0, myS = 0, hoverI = -1, mpx = -9999, mpy = -9999, running = false, visible = true;

  function size(){
    var r = cv.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var h1 = $(".brand-h1", hero), tag = $(".hero-tag", hero);
    var a = h1 ? h1.getBoundingClientRect() : null, b = tag ? tag.getBoundingClientRect() : a;
    cx = W / 2; cy = a ? ((a.top + b.bottom) / 2 - r.top) : H * 0.36;
    R = Math.min(W * 0.46, 700);
  }
  function proj(n, yaw, tiltAdd){
    var g = RING[n.ring], a = n.a + yaw * (n.ring === 1 ? -1 : 1), rr = g.r * R, t = g.t + tiltAdd;
    var x = Math.cos(a) * rr, z0 = Math.sin(a) * rr, y = z0 * Math.sin(t), z = z0 * Math.cos(t);
    var c = Math.cos(g.roll), s = Math.sin(g.roll), x2 = x * c - y * s, y2 = x * s + y * c;
    var k = 1500 / (1500 + z);
    n.sx = cx + x2 * k; n.sy = cy + y2 * k; n.sz = z; n.k = k;
  }
  function ringPath(gi, yaw, tiltAdd, back){
    var g = RING[gi], rr = g.r * R, t = g.t + tiltAdd, c = Math.cos(g.roll), s = Math.sin(g.roll), first = true;
    ctx.beginPath();
    for (var j = 0; j <= 72; j++){
      var a = j / 72 * Math.PI * 2, z0 = Math.sin(a) * rr;
      if ((z0 > 0) !== back){ first = true; continue; }
      var x = Math.cos(a) * rr, y = z0 * Math.sin(t), z = z0 * Math.cos(t), k = 1500 / (1500 + z);
      var X = cx + (x * c - y * s) * k, Y = cy + (x * s + y * c) * k;
      if (first){ ctx.moveTo(X, Y); first = false; } else ctx.lineTo(X, Y);
    }
    ctx.strokeStyle = back ? "rgba(120,150,230,.13)" : "rgba(140,172,255,.34)"; ctx.lineWidth = back ? 1 : 1.25; ctx.stroke();
  }
  function dot(n, back){
    var depth = clamp((R - n.sz) / (2 * R), 0, 1);            /* 1 = 가장 앞 */
    var rad = (2.4 + 5.2 * depth) * (1 + n.hot * 0.8), al = (back ? 0.26 : 0.46) + 0.5 * depth * (back ? 0.3 : 1);
    var c = n.col;
    if (n.hot > 0.02 || !back){
      var g = ctx.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, rad * (3.2 + n.hot * 3));
      g.addColorStop(0, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (0.30 * depth + 0.5 * n.hot).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.sx, n.sy, rad * (3.2 + n.hot * 3), 0, 6.2832); ctx.fill();
    }
    ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + al.toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(n.sx, n.sy, rad, 0, 6.2832); ctx.fill();
    if (!back && depth > 0.6){ ctx.strokeStyle = "rgba(255,255,255," + (0.35 * depth).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(n.sx, n.sy, rad + 3, 0, 6.2832); ctx.stroke(); }
  }
  function label(n, strong){
    if (!n.name || W < 1000) return;
    var right = n.sx > cx, tx = n.sx + (right ? 14 : -14);
    ctx.font = "600 12.5px Pretendard,system-ui,sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = right ? "left" : "right";
    var w = ctx.measureText(n.name).width, padX = 9, bx = right ? tx - padX + 2 : tx - w - padX - 2, by = n.sy - 12;
    ctx.fillStyle = "rgba(10,17,32," + (strong ? 0.92 : 0.66) + ")"; ctx.strokeStyle = "rgba(150,180,255," + (strong ? 0.55 : 0.22) + ")"; ctx.lineWidth = 1;
    rr(bx, by, w + padX * 2, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(226,234,255," + (strong ? 1 : 0.78) + ")"; ctx.fillText(n.name, right ? tx + 2 : tx - 2, n.sy + 0.5);
  }
  function rr(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function draw(dt){
    tNow += dt; mxS += (mxT - mxS) * Math.min(1, dt * 3); myS += (myT - myS) * Math.min(1, dt * 3);
    var tiltAdd = myS * 0.10, i, n;
    ctx.clearRect(0, 0, W, H);
    var yaw = tNow * 0.07 + mxS * 0.35;
    for (i = 0; i < N; i++){ n = nodes[i]; var keep = n.a; n.a = keep + tNow * RING[n.ring].w * 0.6; proj(n, yaw, tiltAdd); n.a = keep; n.hot = Math.max(0, n.hot - dt * 1.1); }

    /* 신호 내보내기 */
    if (!RM && tNow > nextPulse){
      nextPulse = tNow + 0.28 + Math.random() * 0.5;
      var src = nodes[(Math.random() * N) | 0]; src.hot = 1; pulses.push({n: src, u: 0, v: 0.72 + Math.random() * 0.3});
    }
    /* 전략마다 가운데로 이어진 가는 줄 — 가운데(제목 글)에 가까울수록 사라진다 */
    for (i = 0; i < N; i++){
      n = nodes[i]; var sg = ctx.createLinearGradient(n.sx, n.sy, cx, cy), sa = n.sz > 0 ? 0.07 : 0.17;
      sg.addColorStop(0, "rgba(" + n.col[0] + "," + n.col[1] + "," + n.col[2] + "," + sa + ")"); sg.addColorStop(0.62, "rgba(" + n.col[0] + "," + n.col[1] + "," + n.col[2] + ",0)");
      ctx.strokeStyle = sg; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(n.sx, n.sy); ctx.lineTo(cx, cy); ctx.stroke();
    }
    /* 뒤쪽 궤도 · 점 */
    for (i = 0; i < 3; i++) ringPath(i, yaw, tiltAdd, true);
    for (i = 0; i < N; i++) if (nodes[i].sz > 0) dot(nodes[i], true);

    /* 가운데 — 한 계좌 */
    coreGlow = Math.max(0, coreGlow - dt * 1.4);
    var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5);
    cg.addColorStop(0, "rgba(91,140,255," + (0.20 + coreGlow * 0.14).toFixed(3) + ")"); cg.addColorStop(0.55, "rgba(91,140,255,.05)"); cg.addColorStop(1, "rgba(91,140,255,0)");
    ctx.fillStyle = cg; ctx.fillRect(cx - R * 0.5, cy - R * 0.5, R, R);
    for (i = ripples.length - 1; i >= 0; i--){
      var rp = ripples[i]; rp.u += dt * 0.9; if (rp.u >= 1){ ripples.splice(i, 1); continue; }
      ctx.strokeStyle = "rgba(140,175,255," + (0.42 * (1 - rp.u)).toFixed(3) + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, 40 + rp.u * R * 0.5, (40 + rp.u * R * 0.5) * 0.36, 0, 0, 6.2832); ctx.stroke();
    }
    /* 신호 줄기 — 전략에서 가운데로 */
    for (i = pulses.length - 1; i >= 0; i--){
      var p = pulses[i]; p.u += dt * p.v; n = p.n;
      if (p.u >= 1){ pulses.splice(i, 1); coreGlow = 1; ripples.push({u: 0}); continue; }
      var e = p.u * p.u * (3 - 2 * p.u), tail = Math.max(0, e - 0.16);
      var bend = (n.sx > cx ? -1 : 1) * 46;                       /* 살짝 휜 길 */
      var hx = (n.sx + cx) / 2, hy = (n.sy + cy) / 2 + bend;
      var at = (function(n, hx, hy){ return function(u){ var a = 1 - u; return [a * a * n.sx + 2 * a * u * hx + u * u * cx, a * a * n.sy + 2 * a * u * hy + u * u * cy]; }; })(n, hx, hy);
      ctx.strokeStyle = "rgba(" + n.col[0] + "," + n.col[1] + "," + n.col[2] + ",.10)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(n.sx, n.sy); ctx.quadraticCurveTo(hx, hy, cx, cy); ctx.stroke();
      var A = at(tail), B = at(e), lg = ctx.createLinearGradient(A[0], A[1], B[0], B[1]);
      lg.addColorStop(0, "rgba(" + n.col[0] + "," + n.col[1] + "," + n.col[2] + ",0)"); lg.addColorStop(1, "rgba(" + n.col[0] + "," + n.col[1] + "," + n.col[2] + ",.95)");
      ctx.strokeStyle = lg; ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(A[0], A[1]);
      for (var q = 1; q <= 6; q++){ var P = at(tail + (e - tail) * q / 6); ctx.lineTo(P[0], P[1]); } ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.beginPath(); ctx.arc(B[0], B[1], 3, 0, 6.2832); ctx.fill();
    }
    /* 앞쪽 궤도 · 점 · 이름표 */
    for (i = 0; i < 3; i++) ringPath(i, yaw, tiltAdd, false);
    var front = [];
    for (i = 0; i < N; i++) if (nodes[i].sz <= 0){ dot(nodes[i], false); front.push(nodes[i]); }
    hoverI = -1; var best = 30 * 30;
    for (i = 0; i < N; i++){ var dx = nodes[i].sx - mpx, dy = nodes[i].sy - mpy, d2 = dx * dx + dy * dy; if (d2 < best){ best = d2; hoverI = i; } }
    front.sort(function(a, b){ return a.sz - b.sz; });
    var shown = 0;
    for (i = 0; i < front.length && shown < 4; i++){
      n = front[i]; if (Math.abs(n.sx - cx) < R * 0.52 || n.sy < 96 || n === nodes[hoverI]) continue;   /* 제목 글 위로는 이름표를 올리지 않는다 */
      label(n, false); shown++;
    }
    if (hoverI >= 0){ nodes[hoverI].hot = Math.max(nodes[hoverI].hot, 0.8); label(nodes[hoverI], true); }
  }
  function loop(ts){
    if (!running) return;
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    draw(dt); requestAnimationFrame(loop);
  }
  function start(){ if (running || RM || !visible || doc.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  function stop(){ running = false; }
  size(); cv.classList.add("on");
  if (RM){ tNow = 3; draw(0.016); return; }
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if (visible) start(); else stop(); }, {threshold: 0}).observe(cv);
  }
  doc.addEventListener("visibilitychange", function(){ if (doc.hidden) stop(); else start(); });
  window.addEventListener("resize", function(){ size(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(size);
  setTimeout(size, 900);
  if (FINE) hero.addEventListener("pointermove", function(e){
    var r = cv.getBoundingClientRect(); mpx = e.clientX - r.left; mpy = e.clientY - r.top;
    mxT = clamp((e.clientX / window.innerWidth - 0.5) * 2, -1, 1); myT = clamp((mpy / Math.max(1, H) - 0.4) * 2, -1, 1);
  }, {passive: true});
  hero.addEventListener("pointerleave", function(){ mpx = mpy = -9999; mxT = 0; myT = 0; });
  start();
})();

/* ───────── 거래 벽 칸 — 왼쪽부터 차례로 ───────── */
(function(){
  function stagger(g){ $$(".rwr-b", g).forEach(function(b){ [].forEach.call(b.children, function(el, i){ el.style.animationDelay = Math.min(900, i * 14) + "ms"; }); }); }
  $$(".rw-grid.rw-r").forEach(function(g){
    stagger(g);
    if ("MutationObserver" in window) new MutationObserver(function(){ stagger(g); }).observe(g, {childList: true});
  });
})();

/* ───────── 곡선 — 처음 보일 때 왼쪽에서 오른쪽으로 그린다 ───────── */
(function(){
  if (RM || !("IntersectionObserver" in window)) return;
  function drawIn(host){
    $$("svg path", host).forEach(function(p){
      try {
        var cs = getComputedStyle(p);
        if (cs.fill !== "none" || cs.stroke === "none" || (cs.strokeDasharray && cs.strokeDasharray !== "none")) return;
        var len = p.getTotalLength(); if (!(len > 200)) return;
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len; p.getBoundingClientRect();
        p.style.transition = "stroke-dashoffset 1.7s cubic-bezier(.16,1,.3,1)"; p.style.strokeDashoffset = "0";
        setTimeout(function(){ p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; p.style.transition = ""; }, 1900);
      } catch (e) {}
    });
  }
  ["#bigCurve", "#curveBody", "#plot", ".sm-plot"].forEach(function(s){
    var host = $(s); if (!host) return;
    var io = new IntersectionObserver(function(es){ if (es[0].isIntersecting){ io.disconnect(); setTimeout(function(){ drawIn(host); }, 250); } }, {threshold: 0.25});
    io.observe(host);
  });
})();

/* ───────── 새로 들어온 줄 — 잠깐 밝아진다(최근 체결 목록) ───────── */
(function(){
  var feed = $("#feed"); if (!feed || RM || !("MutationObserver" in window)) return;
  var seen = null;
  function keyOf(el){ return (el.textContent || "").replace(/\s+/g, " ").slice(0, 90); }
  function scan(){
    var rows = [].slice.call(feed.children), now = {};
    rows.forEach(function(el){ var k = keyOf(el); now[k] = 1; if (seen && !seen[k]) el.classList.add("fx-new"); });
    seen = now;
  }
  new MutationObserver(scan).observe(feed, {childList: true});
  setTimeout(scan, 1500);
})();

scrollTick();
})();
