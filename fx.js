/* 룰로그 공용 모션 층 (12-19 10차 · 바깥 AI 재평가 반영) — 네 화면이 같이 쓴다.
   원칙: 가짓수를 줄이고 하나를 크게 · 움직임은 실제 자료에서 나온다(지어낸 체결 없음) · transform / opacity만 움직인다.
   · 히어로: 전략 궤도(앞 호가 현황판 바로 위로 오게 투영) → 최근 체결 순서대로 신호가 현황판 위 테두리에 꽂힌다 → 테두리 빛 + 차트 끝점 파동.
   · 현황판: 안쪽 층이 Z축으로 떠 있는 채 누워 있다가 스크롤하면 내려앉는다. 마우스를 올리면 바로 선다(차트 눈금이 어긋나지 않게).
   · '거래 한 건이 기록이 되기까지' 고정 장면(첫 화면 · 데스크탑): 실제 끝난 거래 한 건을 스크롤로 되감는다.
   · 거래 벽: 3D로 떠 있다가 스크롤하면 표로 눕는다 · 상품 사진: 닦아내기 등장 + 실제 자료 조각이 겹친다.
   · 움직임 줄이기(prefers-reduced-motion)를 켠 기기에서는 정지 화면만 그린다. */
(function(){
"use strict";
if (window.__RL_FX) return; window.__RL_FX = 2;
var doc = document, root = doc.documentElement;
/* 12-20 쪽 넘김(fx.css @view-transition): 넘김이 건너뛰어지면(다음 쪽이 넘김을 안 켬 · 뒤 창 · 크기 바뀜) 브라우저가 그 넘김의 프라미스를 거절한다.
   받는 곳이 없으면 콘솔에 'Uncaught (in promise) InvalidStateError: Transition was aborted … Page already revealed'가 남는다.
   ① 떠나는 쪽(pageswap) · 들어오는 쪽(pagereveal)의 프라미스를 여기서 조용히 받는다.
   ② 넘김을 켜는 쪽(첫 화면 · 현황판 · 날짜별 기록 · 전략 구성)이 아닌 곳(가입 · 요금제 · 로그인 등 서비스 화면 · 이용 안내)으로 갈 때는
      떠나기 전에 넘김을 건너뛴다 — 받는 쪽엔 우리 스크립트가 없어 그쪽에서 거절된 넘김을 받을 길이 없음(12-20 시험: 요금제 화면을 떠날 때 오류 1줄).
   사이트 네 화면끼리 오갈 때의 넘김 효과는 그대로. */
var VT_PAGE = /\/(?:index|main|board|history|sim)?(?:\.html)?$/;
function quietVT(e){
  var vt = e && e.viewTransition; if (!vt) return;
  ["finished", "ready", "updateCallbackDone"].forEach(function(k){
    try { var p = vt[k]; if (p && typeof p.then === "function") p.then(null, function(){}); } catch (_){}
  });
}
window.addEventListener("pageswap", function(e){
  quietVT(e);
  var vt = e && e.viewTransition, act = e && e.activation, to = act && act.entry && act.entry.url;
  if (!vt || !to) return;
  try { if (!VT_PAGE.test(new URL(to, location.href).pathname)) vt.skipTransition(); } catch (_){}
});
window.addEventListener("pagereveal", quietVT);
var RM = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
var FINE = window.matchMedia ? matchMedia("(hover:hover) and (pointer:fine)").matches : true;
var WIDE = window.innerWidth >= 1000;
root.classList.add("fx");
function $(s, p){ return (p || doc).querySelector(s); }
function $$(s, p){ return [].slice.call((p || doc).querySelectorAll(s)); }
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function el(tag, cls, html){ var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
var D = window.SITE_DATA || {};
function NMof(name){ var NM = window.RL_NM || {}; return NM[name] || name || ""; }
function coin(sym){ return String(sym || "").replace(/USDT$/, ""); }
function fmtR(r){ return (r >= 0 ? "+" : "−") + Math.abs(r).toFixed(2) + "R"; }
function fmtP(v){ v = +v; if (!isFinite(v)) return ""; var a = Math.abs(v); return a >= 1000 ? v.toLocaleString("en-US", {maximumFractionDigits: 1}) : a >= 1 ? v.toFixed(3).replace(/0+$/, "").replace(/\.$/, "") : v.toPrecision(4).replace(/0+$/, ""); }
var DEMO = D.demo || {};
var CLOSED = (DEMO.closed || []).slice().sort(function(a, b){ return (b.closed_ms || 0) - (a.closed_ms || 0); });   /* 최근 것이 앞 */
var OPEN = DEMO.open || [];
var PASSED = ((D.static && D.static.teams) || []).filter(function(t){ return t.status === "실거래 통과"; }).slice(0, 27);

/* ───────── 스크롤 값 ───────── */
var sY = 0, ticking = false, onScrollFns = [];
function scrollTick(){
  ticking = false; sY = window.pageYOffset || 0;
  for (var i = 0; i < onScrollFns.length; i++) onScrollFns[i](sY);
}
function req(){ if (!ticking){ ticking = true; requestAnimationFrame(scrollTick); } }
window.addEventListener("scroll", req, {passive: true});
window.addEventListener("resize", req);

/* ───────── 등장(첫 화면은 원래 .rv가 한다 · 다른 화면은 섹션 단위로) ───────── */
(function(){
  if ($(".rv")){   /* 첫 화면: 같은 줄에 선 카드들이 차례로 올라오게 지연만 얹고, 끝나면 지운다(호버가 늦어지지 않게) */
    $$(".rv").forEach(function(n){
      var sib = n.parentNode ? [].filter.call(n.parentNode.children, function(c){ return c.classList && c.classList.contains("rv"); }) : [];
      var i = sib.indexOf(n);
      if (i > 0 && i < 8){
        n.style.transitionDelay = (i * 70) + "ms";
        n.addEventListener("transitionend", function clr(e){ if (e.target === n){ n.style.transitionDelay = ""; n.removeEventListener("transitionend", clr); } });
      }
    });
    return;
  }
  var els = $$("section.sec");
  if (!els.length || RM) return;
  var vh = window.innerHeight;
  els.forEach(function(n){ if (n.getBoundingClientRect().top > vh * 0.9) n.classList.add("fx-rv"); });
  var hid = $$(".fx-rv");
  function show(n){ n.classList.add("in"); }
  if (!("IntersectionObserver" in window)){ hid.forEach(show); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ show(e.target); io.unobserve(e.target); } });
  }, {rootMargin: "0px 0px -8% 0px", threshold: 0});
  hid.forEach(function(n){ io.observe(n); });
  function sweep(){ var h = window.innerHeight; $$(".fx-rv:not(.in)").forEach(function(n){ if (n.getBoundingClientRect().top < h) show(n); }); }
  window.addEventListener("hashchange", function(){ setTimeout(sweep, 60); });
  onScrollFns.push(sweep);
  setTimeout(sweep, 400);
})();

/* ───────── 카드 테두리 스포트라이트(전 카드) + 기울기(요금제 · 상품 사진 · 단계 카드만) ───────── */
(function(){
  if (!FINE || RM) return;
  var SEL = ".prod,.plan,.step,.mo,.sm-c,.d3,.dd-b,.be-g,.who-img,.kpi,.card,.tm,.upc,.mini,.sx-c,.tc,.pz,.bg,.rk,.rd,.rec-more>summary,details.cal-d>summary,.hitem,.custom,.st-acc,.dayx";
  var TILT = ".plan,.who-img,.step";
  var spot = el("div"); spot.id = "fxSpot"; spot.setAttribute("aria-hidden", "true"); doc.body.appendChild(spot);
  var cur = null, raf = 0, px = 0, py = 0, tiltOn = false;
  function leave(){
    if (!cur) return;
    var n = cur; cur = null; spot.classList.remove("on");
    if (tiltOn){
      n.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)"; n.style.transform = "";
      setTimeout(function(){ if (cur !== n){ n.style.transition = ""; n.classList.remove("fx-tilt"); } }, 520);
    }
  }
  function frame(){
    raf = 0; if (!cur) return;
    var r = cur.getBoundingClientRect();
    if (r.width < 40 || r.bottom < 0 || r.top > window.innerHeight){ leave(); return; }
    var x = clamp((px - r.left) / r.width, 0, 1), y = clamp((py - r.top) / r.height, 0, 1);
    spot.style.transform = "translate(" + r.left.toFixed(1) + "px," + r.top.toFixed(1) + "px)";
    spot.style.width = r.width.toFixed(1) + "px"; spot.style.height = r.height.toFixed(1) + "px";
    spot.style.setProperty("--x", (x * 100).toFixed(1) + "%"); spot.style.setProperty("--y", (y * 100).toFixed(1) + "%");
    spot.classList.add("on");
    if (tiltOn){
      var k = r.width > 420 ? 5 : 9;
      cur.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * k).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * k).toFixed(2) + "deg) translateZ(0)";
    }
  }
  doc.addEventListener("pointermove", function(e){
    if (e.pointerType && e.pointerType !== "mouse") return;
    px = e.clientX; py = e.clientY;
    var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (t && t.closest(".hx .shot,.fx-life")) t = null;
    if (t !== cur){
      leave(); cur = t;
      if (cur){
        spot.style.borderRadius = getComputedStyle(cur).borderTopLeftRadius || "16px";   /* 들어올 때 한 번만 읽는다 */
        tiltOn = cur.matches(TILT) && cur.getBoundingClientRect().width <= 700;
        if (tiltOn){ cur.classList.add("fx-tilt"); cur.style.transition = "transform .14s ease-out"; }
      }
    }
    if (cur && !raf) raf = requestAnimationFrame(frame);
  }, {passive: true});
  root.addEventListener("mouseleave", leave);
  window.addEventListener("scroll", function(){ if (cur) leave(); }, {passive: true});
  window.addEventListener("blur", leave);
})();

/* ───────── 히어로: 층이 떠 있는 현황판 ───────── */
var shotFx = null;   /* 신호가 꽂힐 때 부르는 것 */
(function(){
  var shot = $(".hx .shot"); if (!shot) return;
  var rim = el("span", "fx-rim"); rim.setAttribute("aria-hidden", "true"); shot.appendChild(rim);
  function ping(){
    var cs = $$("#bigCurve svg circle").filter(function(c){ return !c.classList.contains("fx-ping"); });
    var c = cs[cs.length - 1]; if (!c) return;
    var p = c.cloneNode(false); p.setAttribute("class", "fx-ping"); p.removeAttribute("id");
    c.parentNode.appendChild(p);
    setTimeout(function(){ if (p.parentNode) p.parentNode.removeChild(p); }, 900);
  }
  shotFx = function(){
    rim.classList.remove("go"); void rim.offsetWidth; rim.classList.add("go");
    ping();
  };
  if (RM || window.innerWidth < 900) return;
  shot.classList.add("fx-deck");
  var gl = el("span", "fx-glare"); gl.setAttribute("aria-hidden", "true"); shot.appendChild(gl);
  var hover = false, mx = 0.5, tmo = 0;
  function apply(){
    var p = clamp(sY / 640, 0, 1), e = p * p * (3 - 2 * p);   /* 처음과 끝이 느린 곡선 — 현황판이 다 보일 때까지 움직임이 남는다 */
    shot.style.setProperty("--rx", (hover ? 0 : 26 * (1 - e)).toFixed(2) + "deg");
    shot.style.setProperty("--ry", (hover ? 0 : (mx - 0.5) * 8 * (1 - e * 0.7)).toFixed(2) + "deg");
    shot.style.setProperty("--sc", (hover ? 1 : 0.9 + 0.1 * e).toFixed(4));
    shot.style.setProperty("--zk", (hover ? 0 : 1 - e).toFixed(3));
    shot.style.setProperty("--gl", hover ? "0" : (1 - e).toFixed(2));
    shot.style.setProperty("--gx", (20 + mx * 60).toFixed(1) + "%");
  }
  function soft(){ shot.classList.add("fx-t"); clearTimeout(tmo); tmo = setTimeout(function(){ shot.classList.remove("fx-t"); }, 520); }
  onScrollFns.push(apply);
  shot.addEventListener("pointerenter", function(){ hover = true; soft(); apply(); });
  shot.addEventListener("pointerleave", function(){ hover = false; soft(); apply(); });
  var hero = $(".hero.hx");
  if (hero && FINE) hero.addEventListener("pointermove", function(e){ mx = clamp(e.clientX / window.innerWidth, 0, 1); req(); }, {passive: true});
  apply();
})();

/* ───────── 히어로: 전략 궤도 — 최근 체결 순서대로 신호가 현황판에 꽂힌다 ───────── */
(function(){
  var hero = $(".hero.hx"); if (!hero) return;
  var shot = $(".shot", hero);
  var cv = el("canvas"); cv.id = "fxCore"; cv.setAttribute("aria-hidden", "true"); hero.insertBefore(cv, hero.firstChild);
  var ctx = cv.getContext && cv.getContext("2d"); if (!ctx) return;
  var N = 27, W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, tx = 0, ty = 0, sw = 0, CAM = 2200;
  var RING = [{r: 0.60, t: 0.24, roll: -0.14, w: 0.085}, {r: 0.80, t: 0.28, roll: 0.09, w: -0.06}, {r: 1.0, t: 0.32, roll: -0.04, w: 0.045}];
  var nodes = [], byName = {};
  for (var i = 0; i < N; i++){
    var tm = PASSED[i] || {}, side = tm.side || "";
    nodes.push({ring: i % 3, a: (Math.floor(i / 3) / 9) * Math.PI * 2 + (i % 3) * 0.41,
      col: side.indexOf("롱") >= 0 ? [14, 203, 129] : side.indexOf("숏") >= 0 ? [110, 152, 255] : [200, 214, 255],
      raw: tm.name || "", hot: 0, tag: "", tagT: 0, sx: 0, sy: 0, sz: 0, k: 1});
    if (tm.name) byName[tm.name] = i;
  }
  /* 재생 차례 = 모의 계좌에서 실제로 끝난 최근 거래(가장 최근 24건)를 옛 것부터 */
  var queue = CLOSED.slice(0, 24).filter(function(t){ return byName[t.team] != null; }).reverse(), qi = 0;
  var pulses = [], hitGlow = 0, tNow = 0, last = 0, nextPulse = 1.1;
  var mxT = 0, myT = 0, mxS = 0, myS = 0, hoverI = -1, mpx = -9999, mpy = -9999, running = false, visible = true;
  var tbL = 0, tbR = 0, tbT = 0, tbB = 0;
  function tight(e){   /* 글자가 실제로 차지한 네모(가운데 정렬된 줄은 줄 폭이 아니라 글자 폭) */
    try { var rg = doc.createRange(); rg.selectNodeContents(e); var q = rg.getBoundingClientRect(); if (q.width) return q; } catch (_){}
    return e.getBoundingClientRect();
  }

  function size(){
    var r = cv.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var h1 = $(".brand-h1", hero), tag = $(".hero-tag", hero);
    var a = h1 ? h1.getBoundingClientRect() : null, b = tag ? tag.getBoundingClientRect() : a;
    cx = W / 2; cy = a ? ((a.top + b.bottom) / 2 - r.top) : H * 0.3;
    R = Math.min(W * 0.39, 560);
    /* 글씨 자리(알약 ~ 단추) — 이 네모 안에는 이름표를 안 띄우고, 뒤를 어둡게 깐다 */
    var top = $(".hx-top", hero), kids = top ? top.children : [], L = 1e9, Rt = -1e9, T = 1e9, B = -1e9;
    for (var j = 0; j < kids.length; j++){
      var q = tight(kids[j]); if (!q || !q.width) continue;
      L = Math.min(L, q.left); Rt = Math.max(Rt, q.right); T = Math.min(T, q.top); B = Math.max(B, q.bottom);
    }
    if (Rt > L){ tbL = L - r.left; tbR = Rt - r.left; tbT = T - r.top; tbB = B - r.top; } else { tbL = tbR = tbT = tbB = 0; }
    if (shot && shot.parentNode){
      var w = shot.parentNode.getBoundingClientRect();     /* 현황판은 3D로 누워 있으니 누운 뒤의 네모 말고 제자리 값으로 */
      tx = w.left + shot.offsetLeft + shot.offsetWidth / 2 - r.left; ty = w.top + shot.offsetTop - r.top; sw = shot.offsetWidth;
    } else { tx = cx; ty = cy + R * 0.42; sw = 0; }
  }
  /* 가까운 반쪽이 아래(현황판 쪽)로 오게: y = -z0·sin(t) */
  function proj(n, yaw, tiltAdd){
    var g = RING[n.ring], a = n.a + yaw * (n.ring === 1 ? -1 : 1), rr = g.r * R, t = g.t + tiltAdd;
    var x = Math.cos(a) * rr, z0 = Math.sin(a) * rr, y = -z0 * Math.sin(t), z = z0 * Math.cos(t);
    var c = Math.cos(g.roll), s = Math.sin(g.roll), x2 = x * c - y * s, y2 = x * s + y * c;
    var k = CAM / (CAM + z);
    n.sx = cx + x2 * k; n.sy = cy + y2 * k; n.sz = z; n.k = k;
  }
  function ringPath(gi, yaw, tiltAdd, back){
    var g = RING[gi], rr = g.r * R, t = g.t + tiltAdd, c = Math.cos(g.roll), s = Math.sin(g.roll), first = true;
    ctx.beginPath();
    for (var j = 0; j <= 96; j++){
      var a = j / 96 * Math.PI * 2, z0 = Math.sin(a) * rr;
      if ((z0 > 0) !== back){ first = true; continue; }
      var x = Math.cos(a) * rr, y = -z0 * Math.sin(t), z = z0 * Math.cos(t), k = CAM / (CAM + z);
      var X = cx + (x * c - y * s) * k, Y = cy + (x * s + y * c) * k;
      if (first){ ctx.moveTo(X, Y); first = false; } else ctx.lineTo(X, Y);
    }
    ctx.strokeStyle = back ? "rgba(120,150,230,.12)" : "rgba(150,180,255,.26)"; ctx.lineWidth = 1; ctx.stroke();
  }
  function rgba(c, a){ return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")"; }
  /* 글씨 자리(알약 ~ 요금 줄) 안으로 들어온 점은 지운다 — 글 옆을 점이 지나가면 읽는 데 걸린다. 0 = 안 보임 · 1 = 다 보임 */
  function clearOf(n){
    if (tbR <= tbL) return 1;
    var dx = Math.max(tbL - n.sx, n.sx - tbR, 0), dy = Math.max(tbT - n.sy, n.sy - tbB, 0);
    return clamp((Math.sqrt(dx * dx + dy * dy) - 14) / 46, 0, 1);
  }
  function dot(n, back){
    var depth = clamp((R - n.sz) / (2 * R), 0, 1);            /* 1 = 가장 앞 */
    var clr = clearOf(n), rad = (2.5 + 3.5 * depth) * (1 + n.hot * 0.9), al = ((back ? 0.25 : 0.45) + 0.4 * depth * (back ? 0.3 : 1)) * clr, c = n.col;
    /* 12-20: 화면이 숨겨진 탭 · 크기 0일 때 좌표가 NaN이 되어 createRadialGradient가 오류를 냄 → 그 점은 건너뜀 */
    if (!isFinite(n.sx) || !isFinite(n.sy) || !isFinite(rad) || !isFinite(depth)) return;
    if (clr <= 0.02) return;
    if (n.hot > 0.02){   /* 빛은 거래가 재생되는 점에만 */
      var g = ctx.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, rad * (3 + n.hot * 3));
      g.addColorStop(0, rgba(c, 0.5 * n.hot * clr)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.sx, n.sy, rad * (3 + n.hot * 3), 0, 6.2832); ctx.fill();
    }
    ctx.fillStyle = rgba(c, Math.min(1, al)); ctx.beginPath(); ctx.arc(n.sx, n.sy, rad, 0, 6.2832); ctx.fill();
  }
  /* 이름표 — 상자 없이 글자만. 신호를 낼 때 잠깐, 또는 마우스를 댔을 때 */
  /* 캔버스 글자는 낱말표(top.js)를 거쳐 그린다. 한국어면 그대로 */
  var trMemo = {};
  function tr(s){
    if (!s || window.RL_LANG !== "en") return s;
    var v = trMemo[s] || (window.RL_T ? window.RL_T(s) : s); if (v !== s) trMemo[s] = v; return v;
  }
  function label(n, text, alpha){
    text = tr(text);
    if (!text || W < 1000 || alpha <= 0.02 || n.sx < 190 || n.sx > W - 190) return;
    var right = n.sx > cx, x0 = n.sx + (right ? 16 : -16);
    ctx.font = "600 13px Pretendard,system-ui,sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = right ? "left" : "right";
    var w = ctx.measureText(text).width, bx0 = right ? x0 : x0 - w, bx1 = bx0 + w;
    if (tbR > tbL && bx1 > tbL - 16 && bx0 < tbR + 16 && n.sy + 10 > tbT - 10 && n.sy - 10 < tbB + 10) return;   /* 글씨 위에는 안 띄움 */
    ctx.strokeStyle = "rgba(7,11,22," + (0.9 * alpha).toFixed(3) + ")"; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeText(text, x0, n.sy);
    ctx.fillStyle = "rgba(226,234,255," + alpha.toFixed(3) + ")"; ctx.fillText(text, x0, n.sy);
  }
  function fire(){
    var src, tag = "";
    if (queue.length){
      var t = queue[qi % queue.length]; qi++;
      src = nodes[byName[t.team]]; tag = NMof(t.team) + " · " + coin(t.sym) + " " + (t.side || "");
    } else { src = nodes[(Math.random() * N) | 0]; }
    src.hot = 1; src.tag = tag; src.tagT = 1.9;
    pulses.push({n: src, u: 0, v: 1.25});
  }
  function draw(dt){
    tNow += dt; mxS += (mxT - mxS) * Math.min(1, dt * 3); myS += (myT - myS) * Math.min(1, dt * 3);
    var tiltAdd = myS * 0.12, i, n;
    ctx.clearRect(0, 0, W, H);
    var yaw = tNow * 0.07 + mxS * 0.5;
    for (i = 0; i < N; i++){ n = nodes[i]; var keep = n.a; n.a = keep + tNow * RING[n.ring].w * 0.6; proj(n, yaw, tiltAdd); n.a = keep; n.hot = Math.max(0, n.hot - dt * 0.9); n.tagT = Math.max(0, n.tagT - dt); }
    if (!RM && tNow > nextPulse){ nextPulse = tNow + 2.0 + Math.random() * 1.2; fire(); }

    for (i = 0; i < 3; i++) ringPath(i, yaw, tiltAdd, true);
    for (i = 0; i < N; i++) if (nodes[i].sz > 0) dot(nodes[i], true);
    for (i = 0; i < 3; i++) ringPath(i, yaw, tiltAdd, false);
    for (i = 0; i < N; i++) if (nodes[i].sz <= 0) dot(nodes[i], false);

    /* 신호 줄기 */
    for (i = pulses.length - 1; i >= 0; i--){
      var p = pulses[i]; p.u += dt * p.v; n = p.n;
      if (p.u >= 1){ pulses.splice(i, 1); hitGlow = 1; if (shotFx) shotFx(); continue; }
      var e = p.u * p.u * (3 - 2 * p.u), tail = Math.max(0, e - 0.28);
      var hx = (n.sx + tx) / 2 + (n.sx > tx ? 46 : -46), hy = (n.sy + ty) / 2 - 26;
      var at = (function(n, hx, hy){ return function(u){ var a = 1 - u; return [a * a * n.sx + 2 * a * u * hx + u * u * tx, a * a * n.sy + 2 * a * u * hy + u * u * ty]; }; })(n, hx, hy);
      ctx.strokeStyle = rgba(n.col, 0.14); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(n.sx, n.sy); ctx.quadraticCurveTo(hx, hy, tx, ty); ctx.stroke();
      var A = at(tail), B = at(e), lg = ctx.createLinearGradient(A[0], A[1], B[0], B[1]);
      lg.addColorStop(0, rgba(n.col, 0)); lg.addColorStop(1, rgba(n.col, 0.98));
      ctx.strokeStyle = lg; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(A[0], A[1]);
      for (var q = 1; q <= 8; q++){ var P = at(tail + (e - tail) * q / 8); ctx.lineTo(P[0], P[1]); } ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.96)"; ctx.beginPath(); ctx.arc(B[0], B[1], 4.5, 0, 6.2832); ctx.fill();
    }
    /* 꽂히는 자리의 빛 */
    hitGlow = Math.max(0, hitGlow - dt * 1.6);
    if (hitGlow > 0.01){
      var hg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 220);
      hg.addColorStop(0, "rgba(120,165,255," + (0.5 * hitGlow).toFixed(3) + ")"); hg.addColorStop(1, "rgba(120,165,255,0)");
      ctx.fillStyle = hg; ctx.fillRect(tx - 220, ty - 220, 440, 440);
    }
    /* 글씨 뒤 어둠 — 궤도 점 · 빛이 제목 · 설명 글 밑을 지나가도 글이 묻히지 않게 */
    if (tbR > tbL){
      var scx = (tbL + tbR) / 2, scy = (tbT + tbB) / 2, srx = (tbR - tbL) / 2 + 90, sry = (tbB - tbT) / 2 + 56;
      ctx.save(); ctx.translate(scx, scy); ctx.scale(srx, sry);
      var sc = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      sc.addColorStop(0, "rgba(7,11,22,.80)"); sc.addColorStop(0.6, "rgba(7,11,22,.64)"); sc.addColorStop(1, "rgba(7,11,22,0)");
      ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    /* 이름표 */
    for (i = 0; i < N; i++){ n = nodes[i]; if (n.tagT > 0 && n.tag) label(n, n.tag, clamp(n.tagT / 0.4, 0, 1)); }
    hoverI = -1; var best = 32 * 32;
    for (i = 0; i < N; i++){ var dx = nodes[i].sx - mpx, dy = nodes[i].sy - mpy, d2 = dx * dx + dy * dy; if (d2 < best){ best = d2; hoverI = i; } }
    if (hoverI >= 0 && !(nodes[hoverI].tagT > 0)){ nodes[hoverI].hot = Math.max(nodes[hoverI].hot, 0.8); label(nodes[hoverI], NMof(nodes[hoverI].raw), 1); }
    /* 무엇을 재생하는지 밝힌다 */
    if (queue.length && sw && W >= 1000){
      ctx.font = "600 12px Pretendard,system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "rgba(135,152,186,.9)"; ctx.fillText(tr("모의 계좌의 최근 체결 " + queue.length + "건을 순서대로 재생합니다"), tx - sw / 2 + 4, ty - 12);
    }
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
  setTimeout(size, 900); setTimeout(size, 2500);
  if (FINE) hero.addEventListener("pointermove", function(e){
    var r = cv.getBoundingClientRect(); mpx = e.clientX - r.left; mpy = e.clientY - r.top;
    mxT = clamp((e.clientX / window.innerWidth - 0.5) * 2, -1, 1); myT = clamp((mpy / Math.max(1, H) - 0.4) * 2, -1, 1);
  }, {passive: true});
  hero.addEventListener("pointerleave", function(){ mpx = mpy = -9999; mxT = 0; myT = 0; });
  start();
})();

/* ───────── 첫 화면: '거래 한 건이 기록이 되기까지' 고정 장면 ─────────
   모의 계좌에서 실제로 끝난 거래 한 건(가장 최근에 이익으로 끝난 것)을 스크롤로 되감는다. 가격 길은 그리지 않는다(자료에 없으므로). */
(function(){
  var rec = $("#record"); if (!rec || RM || !WIDE || !CLOSED.length) return;
  /* 고정 예시 = 모의 계좌에서 실제로 익절한 12-15 NEAR 숏(+2.82R) */
  var T = {sym:"NEARUSDT", side:"숏", team:"쌍봉 숏팀", entry:2.689, stop:2.805, tp:2.341, lev:12, pnl:188.01, pnl_R:2.82, opened_ms:1796918524000, closed_ms:1797301922000};
  var rr = Math.abs(T.tp - T.entry) / Math.abs(T.entry - T.stop);         /* 익절까지 몇 R */
  var span = rr + 1, fEntry = 1 / span, fExit = clamp((T.pnl_R + 1) / span, 0, 1);
  var ti = -1; PASSED.forEach(function(t, k){ if (t.name === T.team) ti = k; });
  var dts = ""; for (var k = 0; k < 27; k++) dts += '<i' + (k === ti ? ' class="on"' : '') + '></i>';
  function day(ms){ var d = new Date(ms + 324e5); return (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 " + ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2); }
  var hrs = Math.max(0, (T.closed_ms - T.opened_ms) / 3600000), held = hrs >= 48 ? Math.round(hrs / 24) + "일" : hrs >= 1 ? Math.round(hrs) + "시간" : Math.round(hrs * 60) + "분";
  var isShort = (T.side || "").indexOf("숏") >= 0;
  var sec = el("section", "fx-life"); sec.id = "life"; sec.setAttribute("aria-label", "거래 한 건이 기록이 되기까지");
  sec.innerHTML =
    '<div class="fx-life-pin"><div class="wrap fx-life-in">' +
      '<div class="fx-life-tx">' +
        '<h2>거래 한 건이<br>기록이 되기까지</h2>' +
        '<ol class="fx-life-st">' +
          '<li><b>진입 조건이 맞는지 확인합니다</b><span>전략 27개 가운데 조건이 맞은 하나가 신호를 냅니다.</span></li>' +
          '<li><b>주문과 함께 손절 · 익절을 겁니다</b><span>어디서 끝낼지를 들어갈 때 정합니다.</span></li>' +
          '<li><b>정해 둔 대로 끝납니다</b><span>중간에 사람이 고치지 않습니다.</span></li>' +
          '<li><b>결과는 그대로 남깁니다</b><span>번 거래도 잃은 거래도 같은 칸 하나입니다.</span></li>' +
        '</ol>' +
        '<p class="fx-life-src">모의 계좌에서 실제로 끝난 거래입니다 · ' + esc(day(T.closed_ms)) + '</p>' +
      '</div>' +
      '<div class="fx-life-stage"><div class="fx-life-card">' +
        '<div class="fx-lc-h"><div><b>' + esc(coin(T.sym)) + '<small>USDT</small></b><em class="' + (isShort ? "s" : "l") + '">' + esc(T.side || "") + '</em></div><span>' + esc(NMof(T.team)) + '</span></div>' +
        '<div class="fx-lc-dots" aria-hidden="true">' + dts + '</div>' +
        '<div class="fx-lc-bar"><div class="fx-lc-track"><i class="sl"></i><i class="tp"></i><i class="fill"></i><i class="en"></i><i class="mk"></i></div>' +
          '<div class="fx-lc-lv"><span class="a">손절<b>' + esc(fmtP(T.stop)) + '</b></span><span class="b">진입<b>' + esc(fmtP(T.entry)) + '</b></span><span class="c">익절<b>' + esc(fmtP(T.tp)) + '</b></span></div></div>' +
        '<div class="fx-lc-res"><div><span>결과</span><b>' + esc(fmtR(T.pnl_R)) + '</b></div><div><span>손익</span><b>' + (T.pnl >= 0 ? "+" : "−") + Math.abs(T.pnl).toFixed(2) + '<small>USDT</small></b></div><div><span>보유</span><b>' + esc(held) + '</b></div></div>' +
        '<div class="fx-lc-tile" aria-hidden="true"><i></i><span>끝난 거래 ' + CLOSED.length + '건 가운데 한 칸</span></div>' +
      '</div></div>' +
    '</div></div>';
  rec.parentNode.insertBefore(sec, rec);
  var card = $(".fx-life-card", sec), steps = $$(".fx-life-st li", sec), track = $(".fx-lc-track", sec), lv = $(".fx-lc-lv", sec);
  track.style.setProperty("--fe", (fEntry * 100).toFixed(2) + "%"); lv.style.setProperty("--fe", (fEntry * 100).toFixed(2) + "%");
  var lastPh = -1;
  function apply(){
    var r = sec.getBoundingClientRect(), total = r.height - window.innerHeight;
    if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
    var p = clamp(-r.top / Math.max(1, total), 0, 1);
    var ph = p < 0.2 ? 0 : p < 0.42 ? 1 : p < 0.78 ? 2 : 3;
    var run = clamp((p - 0.42) / 0.32, 0, 1), e = run * run * (3 - 2 * run);       /* 3단계: 스크롤만큼 표식이 움직인다 */
    var f = fEntry + (fExit - fEntry) * (ph >= 2 ? e : 0);
    track.style.setProperty("--f", (f * 100).toFixed(2) + "%");
    card.style.setProperty("--tilt", ((1 - p) * 10 - 2).toFixed(2) + "deg");
    card.style.setProperty("--drop", clamp((p - 0.84) / 0.16, 0, 1).toFixed(3));
    if (ph !== lastPh){
      lastPh = ph; card.setAttribute("data-ph", ph);
      steps.forEach(function(li, k){ li.classList.toggle("on", k === ph); li.classList.toggle("done", k < ph); });
    }
  }
  onScrollFns.push(apply); apply();
})();

/* ───────── 거래 벽 — 3D로 떠 있다가 스크롤하면 표로 눕는다 ───────── */
(function(){
  var g = $("#rwGrid"); if (!g || RM || !WIDE || !$(".hero.hx")) return;   /* 첫 화면만 — 현황판 · 기록에서는 첫 화면에 바로 보이는 자리라 눕히지 않는다 */
  var ok = false;
  function prep(){
    var tiles = $$(".rwr-b i", g); if (!tiles.length) return false;
    var mx = 1; tiles.forEach(function(t){ mx = Math.max(mx, t.offsetWidth); });
    tiles.forEach(function(t){ t.style.setProperty("--h", (10 + 46 * t.offsetWidth / mx).toFixed(0) + "px"); });
    g.classList.add("fx-wall"); return true;
  }
  function apply(){
    if (!ok) return;
    var r = g.parentNode.getBoundingClientRect(), vh = window.innerHeight;
    if (r.bottom < -100 || r.top > vh + 300) return;
    g.style.setProperty("--wp", clamp((r.top - vh * 0.46) / (vh * 0.46), 0, 1).toFixed(3));
  }
  ok = prep();
  if ("MutationObserver" in window) new MutationObserver(function(){ ok = prep(); apply(); }).observe(g, {childList: true});
  onScrollFns.push(apply); setTimeout(function(){ if (!ok) ok = prep(); apply(); }, 1200);
})();

/* ───────── 상품 사진 — 닦아내기 등장 + 실제 자료 조각이 겹친다 ───────── */
(function(){
  var rows = $$(".who-item .who-row"); if (!rows.length) return;
  function frag(i){
    var WINS = CLOSED.filter(function(t){ return t.pnl_R > 0; });
    if (i === 0 && WINS.length){
      return '<h6>최근 익절 거래 · 모의 계좌</h6>' + WINS.slice(0, 3).map(function(t){
        return '<p><b>' + esc(coin(t.sym)) + '</b><em>' + esc(t.side || "") + '</em><span class="' + (t.pnl_R >= 0 ? "u" : "d") + '">' + esc(fmtR(t.pnl_R)) + '</span></p>'; }).join("");
    }
    if (i === 1){
      /* 지금 열린 자리(OPEN[0])를 고르지 않고 고정 예시 = NEAR 숏(12-11 01:02 진입 · 12-15 11:32 익절 +2.82R · 위 고정 장면 · sigDemo와 같은 거래) */
      return '<h6>알림 예시 · 모의 계좌 12월 11일 진입</h6><p class="big"><b>NEAR</b><em>숏 진입</em></p><p><span>진입 2.689</span><span>손절 2.805</span></p><p><span>12월 15일 익절</span><span class="u">+2.82R</span></p>';
    }
    if (i === 2) return '<h6>같은 주문이 내 계좌에</h6><div class="fx-wire"><span>룰로그 엔진</span><i></i><span>내 거래소 계좌</span></div>';
    if (i === 3) return '<h6>설정 예시</h6><p><b>계좌 A</b><span>전략 27개 · 건당 0.25%</span></p><p><b>계좌 B</b><span>전략 10개 · 건당 0.15%</span></p>';
    return "";
  }
  rows.forEach(function(row, i){
    var box = $(".who-img", row), img = box && $("img", box); if (!img) return;
    var ph = el("span", "fx-ph"); box.insertBefore(ph, img); ph.appendChild(img);
    var h = frag(i); if (h){ var f = el("div", "fx-frag", h); f.setAttribute("aria-hidden", "true"); box.appendChild(f); }
    box.classList.add("fx-photo");
  });
  if (RM || !WIDE) return;
  var boxes = $$(".who-img.fx-photo");
  function apply(){
    var vh = window.innerHeight;
    boxes.forEach(function(b){
      var r = b.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return;
      var t = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
      b.style.setProperty("--py", (t * -26).toFixed(1) + "px");
      b.style.setProperty("--fy", (t * 46).toFixed(1) + "px");
    });
  }
  onScrollFns.push(apply); apply();
})();

/* ───────── 곡선 — 처음 보일 때 왼쪽에서 오른쪽으로 닦아내며 나타난다(선과 면이 같이) ───────── */
(function(){
  if (RM || !("IntersectionObserver" in window)) return;
  ["#bigCurve", "#curveBody", "#plot"].forEach(function(s){
    $$(s).forEach(function(host){
      var io = new IntersectionObserver(function(es){
        if (!es[0].isIntersecting) return; io.disconnect();
        host.classList.add("fx-wipe"); setTimeout(function(){ host.classList.remove("fx-wipe"); }, 1700);
      }, {threshold: 0.25});
      io.observe(host);
    });
  });
})();

/* ───────── 새로 들어온 줄 — 잠깐 밝아진다(최근 체결 목록) ───────── */
(function(){
  var feed = $("#feed"); if (!feed || RM || !("MutationObserver" in window)) return;
  var seen = null;
  function keyOf(n){ return (n.textContent || "").replace(/\s+/g, " ").slice(0, 90); }
  function scan(){
    var rows = [].slice.call(feed.children), now = {};
    rows.forEach(function(n){ var k = keyOf(n); now[k] = 1; if (seen && !seen[k]) n.classList.add("fx-new"); });
    seen = now;
  }
  new MutationObserver(scan).observe(feed, {childList: true});
  setTimeout(scan, 1500);
})();

/* ───────── 숫자가 바뀔 때 0.38초 동안 이어서 바뀐다(자릿수 굴리기 아님 · 전략 구성 화면) ───────── */
(function(){
  if (RM || !("MutationObserver" in window)) return;
  var hosts = $$("[data-fx-num]"); if (!hosts.length) return;
  var RE = /^([^\d\-+−]*)([+\-−]?)(\d[\d,]*)(\.\d+)?(.*)$/;
  function parse(s){ var m = RE.exec(s); if (!m) return null; var v = parseFloat((m[3] + (m[4] || "")).replace(/,/g, "")); if (m[2] === "-" || m[2] === "−") v = -v; return {pre: m[1], sign: m[2], dec: m[4] ? m[4].length - 1 : 0, comma: m[3].indexOf(",") >= 0, post: m[5], v: v}; }
  function fmt(v, t){ var a = Math.abs(v).toFixed(t.dec); if (t.comma){ var p = a.split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); a = p.join("."); } var s = v < 0 ? (t.sign === "-" ? "-" : "−") : (t.sign === "+" ? "+" : ""); return t.pre + s + a + t.post; }
  hosts.forEach(function(h){
    var prev = h.textContent, busy = false, raf = 0;
    new MutationObserver(function(){
      if (busy) return;
      var now = h.textContent; if (now === prev) return;
      var a = parse(prev), b = parse(now); prev = now;
      if (!a || !b || a.post !== b.post || a.pre !== b.pre || h.children.length) return;
      cancelAnimationFrame(raf); var t0 = performance.now();
      (function step(ts){
        var u = clamp((ts - t0) / 380, 0, 1), e = 1 - Math.pow(1 - u, 3);
        busy = true; h.textContent = u >= 1 ? now : fmt(a.v + (b.v - a.v) * e, b); busy = false;
        if (u < 1) raf = requestAnimationFrame(step);
      })(t0);
    }).observe(h, {childList: true, characterData: true, subtree: true});
  });
})();

scrollTick();
})();
