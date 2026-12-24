/* 룰로그 공용 머리띠 · 언어 전환 — 다섯 화면이 같이 쓴다.
   한국어 화면이 원본이고, 영어는 그 화면이 그린 글자를 lang_en.js의 낱말표로 바꿔 보여 준다.
   그래서 숫자 · 짜임 · 단추는 한 벌뿐이고, 한국어 글을 고쳤는데 낱말표에 없으면 그 줄만 한국어로 남는다.
   어느 언어인지: 주소의 ?lang=en · ko → 저장된 선택(rl_lang) → 브라우저 언어(한국어면 한국어, 아니면 영어). */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, V = "1224zb";

  function saved() {
    var m = /(?:^|;\s*)rl_lang=(ko|en)\b/.exec(doc.cookie || ""); if (m) return m[1];
    try { m = localStorage.getItem("rl_lang"); } catch (e) { m = null; }
    return m === "ko" || m === "en" ? m : "";
  }
  function save(l) {
    try { localStorage.setItem("rl_lang", l); } catch (e) {}
    try { doc.cookie = "rl_lang=" + l + "; path=/; max-age=31536000; SameSite=Lax"; } catch (e) {}
  }
  var q = /[?&]lang=(ko|en)\b/.exec(location.search), LANG;
  if (q) { LANG = q[1]; save(LANG); }
  else LANG = saved() || (/^ko\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || "ko") ? "ko" : "en");
  window.RL_LANG = LANG;
  window.RL_T = function (s) { return s; };
  root.lang = LANG;

  /* 전환 단추는 지금 보던 화면 · 자리 그대로 언어만 바꾼다 */
  function langHref(l) {
    var s = location.search.replace(/([?&])lang=(ko|en)(&|$)/, function (m, a, b, c) { return c ? a : ""; }).replace(/[?&]$/, "");
    return location.pathname + s + (s ? "&" : "?") + "lang=" + l + location.hash;
  }
  function ui() {
    [].forEach.call(doc.querySelectorAll(".tlang a[data-lang]"), function (a) {
      var l = a.getAttribute("data-lang");
      a.setAttribute("href", langHref(l));
      if (l === LANG) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      a.addEventListener("click", function (e) {
        if (l === LANG) { e.preventDefault(); return; }
        save(l); a.setAttribute("href", langHref(l));
      });
    });
    var b = doc.getElementById("menuBtn"), n = doc.getElementById("navLinks");
    if (b && n) {
      b.addEventListener("click", function () { b.setAttribute("aria-expanded", n.classList.toggle("open") ? "true" : "false"); });
      n.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); } });
    }
    /* 가입 · 요금제 화면은 주소가 다른 곳일 수 있어(저장된 선택을 못 읽음) 언어를 주소에 실어 보낸다 */
    if (LANG === "en") [].forEach.call(doc.querySelectorAll("a[data-app]"), carry);
  }
  function carry(a) {
    var h = a.getAttribute("data-app"); if (!h || /[?&]lang=/.test(h)) return;
    var i = h.indexOf("#"), t = i < 0 ? "" : h.slice(i); if (i >= 0) h = h.slice(0, i);
    h += (h.indexOf("?") < 0 ? "?" : "&") + "lang=en" + t;
    a.setAttribute("data-app", h);
    a.setAttribute("href", String(window.APP_BASE || "").replace(/\/+$/, "") + h);
  }

  if (LANG !== "en") {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", ui); else ui();
    return;
  }

  /* ───────── 영어 ───────── */
  root.classList.add("en", "en-wait");
  var shown = false;
  function show() { if (!shown) { shown = true; root.classList.remove("en-wait"); } }
  setTimeout(show, 4000);   /* 낱말표를 못 받아도 화면은 보인다 */
  doc.write('<script src="lang_en.js?v=' + V + '"><\/script>');

  var HAN = /[\u3131-\u318e\uac00-\ud7a3]|%p/, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var INLINE = { B: 1, EM: 1, I: 1, SPAN: 1, A: 1, SMALL: 1, U: 1, BR: 1, STRONG: 1, CODE: 1, S: 1, SUB: 1, SUP: 1, svg: 1, LABEL: 1, TIME: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, IFRAME: 1 };
  var EN, NAMES, NRE, RULES, RATE = 1350, MISS = {};
  window.RL_MISS = MISS;

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
  function setup() {
    EN = window.RL_EN || { d: {}, names: {}, r: [] };
    NAMES = EN.names || {}; RULES = EN.r || [];
    var ks = Object.keys(NAMES).sort(function (a, b) { return b.length - a.length; });
    NRE = ks.length ? "(?:" + ks.map(esc).join("|") + ")" : "(?!)";
    if (window.SITE_DATA && SITE_DATA.krw_per_usdt) RATE = SITE_DATA.krw_per_usdt;
    TOK = new RegExp(TOKSRC.replace("NAMES", NRE), "g");
  }
  /* 낱말표의 열쇠를 만들 때: 전략 이름 → $ · 날짜 → @ · 숫자 → # 로 바꿔, 숫자가 달라져도 같은 줄로 찾는다 */
  var TOK = null, TOKSRC = "(NAMES)|(\\d{4})년 (\\d{1,2})월 (\\d{1,2})일(?: (\\d{1,2}:\\d{2}))?|(\\d{4})-(\\d{2})-(\\d{2})(?:[ T](\\d{2}:\\d{2})(?::\\d{2})?)?|(20\\d{2})-(0[1-9]|1[0-2])(?![\\d-])|\\(([월화수목금토일])\\)|(\\d{1,2})월 (\\d{1,2})일(?: (\\d{1,2}:\\d{2}))?|(\\d{4})년 (\\d{1,2})월(?!간)|(\\d{1,2})월(?![간별])|(0\\d|1[0-2])-([0-2]\\d|3[01])(?: (\\d{2}:\\d{2})(?::\\d{2})?)?(?![\\d-]|[.,]\\d)|(\\d{1,2}:\\d{2}(?::\\d{2})?)|([+\\uff0b\\u2212-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\u2022{3})";
  function tok(s, T) {
    return s.replace(TOK, function (m, nm, y1, m1, d1, t1, y2, m2, d2, t2, y7, m7, wd, m3, d3, t3, y4, m4, m5, m6, d6, t6, tm, num) {
      if (nm) { T.n.push(NAMES[nm]); return "$"; }
      var v;
      if (y1) v = MON[m1 - 1] + " " + (+d1) + ", " + y1 + (t1 ? ", " + t1 : "");
      else if (y2) v = MON[m2 - 1] + " " + (+d2) + ", " + y2 + (t2 ? ", " + t2 : "");
      else if (y7) v = MON[m7 - 1] + " " + y7;
      else if (wd) v = "(" + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]["월화수목금토일".indexOf(wd)] + ")";
      else if (m3) v = MON[m3 - 1] + " " + (+d3) + (t3 ? ", " + t3 : "");
      else if (y4) v = MON[m4 - 1] + " " + y4;
      else if (m5) v = MON[m5 - 1];
      else if (m6) v = MON[m6 - 1] + " " + (+d6) + (t6 ? ", " + t6 : "");
      if (v) { T.d.push(v); return "@"; }
      T.x.push(tm || num.replace("\uff0b", "+")); return "#";
    });
  }
  function norm(s) { return s.replace(/[\s\u00a0]+/g, " ").trim(); }
  function val(s) { return parseFloat(String(s).replace(/[,+]/g, "").replace("\u2212", "-")) || 0; }
  function comma(v, d) { return v.toLocaleString("en-US", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function usd(w) { var a = Math.abs(w) / RATE; return "US\ue000" + comma(a, a < 10 ? 2 : 0); }
  /* 영어 줄의 자리표시: #1 숫자 · @1 날짜 · $1 전략 이름 · {krw1}=원 값과 달러 참고값 · {man1}=만 원 단위 → 원 · {usd1}=만 원 단위 → 달러만 · {ord1} · {s1}=복수 */
  function fill(en, T) {
    return en.replace(/\{(krw|manw|man|usd|won|ord|s|es|abs|eok|ten)(\d+)\}/g, function (m, f, i) {
      var raw = T.x[i - 1], v = val(raw), sg = /^\s*[-\u2212]/.test(raw) ? "\u2212" : /^\+/.test(raw) ? "+" : "";
      if (f === "krw") return sg + "\u20a9" + comma(Math.abs(v)) + " (\u2248 " + usd(v) + ")";
      if (f === "manw") return sg + "\u20a9" + comma(Math.abs(v) * 1e4);
      if (f === "won") return sg + "\u20a9" + comma(Math.abs(v));
      if (f === "man") return sg + "\u20a9" + comma(Math.abs(v) * 1e4) + " (\u2248 " + usd(v * 1e4) + ")";
      if (f === "eok") return sg + "\u20a9" + comma(Math.abs(v) * 1e8) + " (\u2248 " + usd(v * 1e8) + ")";
      if (f === "usd") return sg + usd(v * 1e4);
      if (f === "ten") return sg + comma(Math.abs(v) * 1e4);
      if (f === "abs") return comma(Math.abs(v), (String(raw).split(".")[1] || "").length);
      if (f === "s") return Math.abs(v) === 1 ? "" : "s";
      if (f === "es") return Math.abs(v) === 1 ? "" : "es";
      var n = Math.abs(v) % 100, k = n % 10; return raw + (n > 10 && n < 14 ? "th" : k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th");
    }).replace(/#(\d+)/g, function (m, i) { return T.x[i - 1] === undefined ? m : T.x[i - 1]; })
      .replace(/@(\d+)/g, function (m, i) { return T.d[i - 1] === undefined ? m : T.d[i - 1]; })
      .replace(/\$(\d+)/g, function (m, i) { return T.n[i - 1] === undefined ? m : T.n[i - 1]; }).replace(/\ue000/g, "$").replace(/ ~ /g, " \u2013 ").replace(/ {2,}/g, " ");
  }
  function look(key) {
    var v = EN.d[key]; if (v !== undefined) return v;
    for (var i = 0; i < RULES.length; i++) { var r = RULES[i]; if (r[0].test(key)) return key.replace(r[0], r[1]); }
    return null;
  }
  /* 규칙(r)의 바뀐 글은 #·@·$ 가 번호 없이 남는다 → 나온 차례대로 번호를 붙인다 */
  function number(en) {
    var a = 0, b = 0, c = 0;
    return en.replace(/US\$/g, "US\ue000").replace(/#(?!\d)/g, function () { return "#" + (++a); }).replace(/@(?!\d)/g, function () { return "@" + (++b); }).replace(/\$(?!\d|\{)/g, function () { return "$" + (++c); });
  }
  function one(s) {
    var T = { x: [], d: [], n: [] }, key = tok(norm(s), T), en = look(key);
    if (en === null) {
      if (!/[\u3131-\u318e\uac00-\ud7a3]/.test(key)) return fill(number(key.replace(/%p/g, " pp")), T);   /* 이름 · 날짜 · 숫자뿐인 글 */
      if (key.indexOf(" \u00b7 ") > 0) {   /* '가 · 나 · 다' 꼴은 조각마다 찾는다 */
        var ps = norm(s).split(" \u00b7 "), out = [], ok = true;
        for (var i = 0; i < ps.length; i++) { var p = HAN.test(ps[i]) || TOKTEST(ps[i]) ? piece(ps[i]) : ps[i]; if (p === null) { ok = false; break; } out.push(p); }
        if (ok) return out.join(" \u00b7 ");
      }
      MISS[key] = (MISS[key] || 0) + 1; return null;
    }
    return fill(number(en), T);
  }
  function TOKTEST(s) { TOK.lastIndex = 0; return TOK.test(s); }
  function piece(s) {
    var T = { x: [], d: [], n: [] }, key = tok(norm(s), T), en = look(key);
    if (en !== null) return fill(number(en), T);
    return /[\u3131-\u318e\uac00-\ud7a3]/.test(key) ? null : fill(number(key.replace(/%p/g, " pp")), T);
  }

  /* 글 사이에 굵은 글씨 · 링크가 섞인 줄은 통째로 한 문장으로 찾는다: 안쪽 조각은 <1>…</1> 로 적는다 */
  function tmpl(el, T, els) {
    var out = "";
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) out += tok(c.nodeValue.replace(/[\s\u00a0]+/g, " "), T);
      else if (c.nodeType === 1) {
        if (c.tagName === "BR") { out += "<br>"; continue; }
        els.push(c); var i = els.length;
        if (!c.textContent.trim() || c.tagName === "svg") out += "<" + i + "/>";
        else out += "<" + i + ">" + tmpl(c, T, els) + "</" + i + ">";
      }
    }
    return out;
  }
  function allInline(el) {
    var k = el.getElementsByTagName("*");
    for (var i = 0; i < k.length; i++) if (!INLINE[k[i].tagName] && !(k[i].namespaceURI && k[i].namespaceURI.indexOf("svg") > 0)) return false;
    return true;
  }
  function mixed(el) {
    var t = false, e = false;
    for (var c = el.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && c.nodeValue.trim()) t = true; else if (c.nodeType === 1) e = true; }
    return t && e;
  }
  function build(el, en, els) {
    var stack = [el], re = /<(\/?)(\d+|br)(\/?)>/g, last = 0, m;
    els.forEach(function (x) { if (x.textContent.trim() && x.tagName !== "svg") while (x.firstChild) x.removeChild(x.firstChild); });
    while (el.firstChild) el.removeChild(el.firstChild);
    function add(s) { if (s) stack[stack.length - 1].appendChild(doc.createTextNode(s)); }
    while ((m = re.exec(en))) {
      add(en.slice(last, m.index)); last = re.lastIndex;
      if (m[2] === "br") { stack[stack.length - 1].appendChild(doc.createElement("br")); continue; }
      if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
      var x = els[m[2] - 1]; if (!x) continue;
      stack[stack.length - 1].appendChild(x);
      if (!m[3]) stack.push(x);
    }
    add(en.slice(last));
  }
  var ATTR = ["title", "aria-label", "alt", "placeholder"];
  function attrs(el) {
    for (var i = 0; i < ATTR.length; i++) {
      var v = el.getAttribute(ATTR[i]); if (v && HAN.test(v)) { var e = one(v); if (e !== null) el.setAttribute(ATTR[i], e); }
    }
    var k = el.getAttribute("data-k"); if (k) { var ke = HAN.test(k) ? one(k) || k : k; if (el.getAttribute("data-ke") !== ke) el.setAttribute("data-ke", ke); }
    if (el.tagName === "A" && el.hasAttribute("data-app")) carry(el);
  }
  function need(s) { return HAN.test(s) || DATE.test(s) || / ~ /.test(s); }
  var DATE = /\d{4}-\d{2}(?:-\d{2}|(?![\d-]))|(?:^|[^\d.,:-])(?:0\d|1[0-2])-(?:[0-2]\d|3[01])(?![\d-]|[.,]\d)/;
  function walk(el) {
    if (SKIP[el.tagName] || el.hasAttribute("lang") && el !== root && el !== doc.body) return;
    attrs(el);
    if (!el.firstChild) return;
    var txt = el.textContent;
    if (need(txt) && mixed(el) && allInline(el)) {
      var T = { x: [], d: [], n: [] }, els = [], key = tmpl(el, T, els).replace(/\s+/g, " ").trim(), en = EN.d[key];
      if (en === undefined) { en = null; for (var i = 0; i < RULES.length; i++) if (RULES[i][2] && RULES[i][0].test(key)) { en = key.replace(RULES[i][0], RULES[i][1]); break; } }
      if (en !== null) { build(el, fill(number(en), T), els); els.forEach(function (x) { attrs(x); if (HAN.test(x.textContent)) walk(x); }); return; }
      if (CHECK && /[\u3131-\u318e\uac00-\ud7a3]/.test(key)) PART[key] = 1;
    }
    for (var c = el.firstChild, nx; c; c = nx) {
      nx = c.nextSibling;
      if (c.nodeType === 1) walk(c);
      else if (c.nodeType === 3 && need(c.nodeValue)) {
        var s = c.nodeValue, r = one(s);
        if (r !== null) { r = (/^[\s\u00a0]/.test(s) ? " " : "") + r + (/[\s\u00a0]$/.test(s) ? " " : ""); if (r !== s) c.nodeValue = r; }
      }
    }
  }
  var CHECK = /[?&]i18n=check\b/.test(location.search), PART = {};
  window.RL_PART = PART;
  function up(n) {   /* 바뀐 조각이 문장 안쪽이면 문장 전체를 다시 본다 */
    var e = n.nodeType === 1 ? n : n.parentElement;
    while (e && INLINE[e.tagName] && e.parentElement && mixed(e.parentElement)) e = e.parentElement;
    return e;
  }
  function title() { if (!HAN.test(doc.title)) return; var t = RL_T(doc.title); if (t !== doc.title) doc.title = t; }
  function start() {
    setup();
    window.RL_T = function (s) { var r = one(String(s)); return r === null ? s : r; };
    title();
    /* 화면이 자료를 다시 읽고 제목을 새로 쓰면(날짜별 기록) 그때마다 다시 옮긴다 */
    var tt = doc.querySelector("title"); if (tt) new MutationObserver(title).observe(tt, { childList: true, characterData: true, subtree: true });
    var md = doc.querySelector('meta[name="description"]'); if (md && HAN.test(md.content)) md.content = RL_T(md.content);
    walk(doc.body); ui(); show();
    var mo = new MutationObserver(function (rs) {
      var seen = [];
      rs.forEach(function (r) {
        var e = up(r.target); if (!e || seen.indexOf(e) >= 0 || !doc.contains(e)) return;
        seen.push(e);
      });
      seen.forEach(function (e) { for (var p = e.parentElement; p; p = p.parentElement) if (seen.indexOf(p) >= 0) return; walk(e); });
      mo.takeRecords();
    });
    mo.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "aria-label", "alt", "data-app"] });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();

/* 12-24 공개 8 */
/* 쪽 넘김 효과(fx.css @view-transition)를 받지 않는 쪽(이용 안내 · 홍보관 · 코드 제작소 · 서비스 화면)으로 갈 때 넘김을 건너뛰는 처리가
   쪽 끝의 fx.js 에만 있어, 쪽이 다 뜨기 전에 다른 쪽을 누르면 받는 쪽에 'InvalidStateError … opt-in disabled'가 남았다(헤드리스에서 재현).
   같은 처리를 머리에서 먼저 붙인다(fx.js 의 것과 같은 규칙 · 두 번 붙어도 해 없음). 넘김 효과가 도는 네 화면끼리는 그대로. */
(function () {
  var VT = /\/(?:index|main|board|history|sim)?(?:\.html)?$/;
  function q(e) { var v = e && e.viewTransition; if (!v) return;
    ["finished", "ready", "updateCallbackDone"].forEach(function (k) { try { var p = v[k]; if (p && typeof p.then === "function") p.then(null, function () {}); } catch (_) {} }); }
  window.addEventListener("pageswap", function (e) {
    q(e);
    var v = e && e.viewTransition, a = e && e.activation, to = a && a.entry && a.entry.url;
    if (!v || !to) return;
    try { if (!VT.test(new URL(to, location.href).pathname)) v.skipTransition(); } catch (_) {}
  });
  window.addEventListener("pagereveal", q);
})();
/* 12-24 공개 8 끝 */

/* 12-24 공개 9 */
/* 쪽 넘김이 겹칠 때: 메뉴를 이어 누르면, 이 쪽이 들어올 때의 넘김이 끝나기 전에 다음 넘김이 시작된다.
   ① 들어올 때의 넘김이 아직 돌고 있으면 이번에 떠나는 넘김은 건너뛴다(다음 쪽은 그대로 바로 뜸 · 넘김 효과만 생략).
   ② 브라우저가 쪽을 이미 그린 뒤에 넘김을 넘겨받으면('… Page already revealed') 그 넘김은 스크립트에 오지 않아 받을 곳이 없다.
      쪽 넘김의 InvalidStateError · AbortError 거절만 조용히 받는다(다른 오류는 그대로 콘솔에 남음). */
(function () {
  if (window.__RL_VT9) return; window.__RL_VT9 = 1;
  var settling = false;
  window.addEventListener("pagereveal", function (e) {
    var v = e && e.viewTransition; if (!v) return;
    settling = true;
    var done = function () { settling = false; };
    try { v.finished.then(done, done); } catch (_) { settling = false; }
  });
  window.addEventListener("pageswap", function (e) {
    var v = e && e.viewTransition; if (!v || !settling) return;
    try { v.skipTransition(); } catch (_) {}
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    if (r && (r.name === "InvalidStateError" || r.name === "AbortError") && /transition/i.test(String(r.message || ""))) e.preventDefault();
  });
})();
/* 12-24 공개 9 끝 */
