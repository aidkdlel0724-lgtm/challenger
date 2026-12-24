/* 룰로그 공용 머리띠 · 언어 전환 — 모든 화면이 같이 쓴다.
   한국어 화면이 원본이고, 다른 말은 그 화면이 그린 글자를 낱말표(lang_en.js · lang_<코드>.js)로 바꿔 보여 준다.
   그래서 숫자 · 짜임 · 단추는 한 벌뿐이고, 한국어 글을 고쳤는데 낱말표에 없으면 그 줄만 영어로, 영어도 없으면 한국어로 남는다.
   어느 언어인지: 주소의 ?lang= → 저장된 선택(rl_lang) → 브라우저 언어(준비된 것 가운데 앞선 것) → 영어. */
(function () {
  "use strict";
  /* ★ 새 언어 켜기: lang_<코드>.js 를 올린 뒤 이 한 줄에 코드를 더한다. 예) "ko en ja es" */
  var ON = "ko en ja zh-CN zh-TW th es pt-BR fr de vi id tr ru".split(" ");
  var NAME = { ko: "한국어", en: "English", ja: "日本語", "zh-CN": "简体中文", "zh-TW": "繁體中文", es: "Español", "pt-BR": "Português", vi: "Tiếng Việt", id: "Bahasa Indonesia", th: "ไทย", tr: "Türkçe", ru: "Русский", de: "Deutsch", fr: "Français",
    it: "Italiano", pl: "Polski", nl: "Nederlands", uk: "Українська", hi: "हिन्दी", ar: "العربية", xx: "Ŵörld têst" };
  var APP_ON = ["ko", "en"];   /* 가입 · 요금제(서비스) 화면이 아는 언어. 나머지 말에서는 영어로 보낸다 */
  var doc = document, root = doc.documentElement, V = "1225f";

  /* 'pt-PT' · 'zh-Hant-HK' 같은 꼴을 우리 코드로. 준비된 언어가 아니면 빈 글 */
  function pick(s) {
    s = String(s || "").toLowerCase().replace(/_/g, "-"); var a = s.split("-")[0], c = a === "in" ? "id" : a;
    if (a === "zh") c = /hant|-tw|-hk|-mo/.test(s) ? "zh-TW" : "zh-CN"; else if (a === "pt") c = "pt-BR";
    if (ON.indexOf(c) >= 0) return c;
    c = c === "zh-TW" ? "zh-CN" : c === "zh-CN" ? "zh-TW" : ""; return c && ON.indexOf(c) >= 0 ? c : "";
  }
  function browser() {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "ko"];
    for (var i = 0; i < ls.length; i++) { var c = pick(ls[i]); if (c) return c; }
    return "en";
  }
  function saved() {
    var m = /(?:^|;\s*)rl_lang=([\w-]+)/.exec(doc.cookie || ""), c = m && pick(m[1]); if (c) return c;
    try { m = localStorage.getItem("rl_lang"); } catch (e) { m = null; }
    return m ? pick(m) : "";
  }
  function save(l) {
    try { localStorage.setItem("rl_lang", l); } catch (e) {}
    try { doc.cookie = "rl_lang=" + l + "; path=/; max-age=31536000; SameSite=Lax"; } catch (e) {}
  }
  var q = /[?&]lang=([\w-]+)/.exec(location.search), CODE = q ? pick(q[1]) : "", LANG;
  if (CODE) save(CODE); else CODE = saved() || browser();
  /* RL_CODE = 실제 언어. RL_LANG 은 'ko'(원본) 아니면 'en'(옮긴 화면) 둘뿐 — 화면들의 RL_LANG === "en" 은 '옮긴 화면이면'이라는 뜻으로 쓴다 */
  LANG = CODE === "ko" ? "ko" : "en";
  window.RL_LANG = LANG; window.RL_CODE = CODE;
  window.RL_T = function (s) { return s; };
  root.lang = CODE === "xx" ? "en" : CODE;
  if (/^(ar|he|fa|ur)$/.test(CODE)) root.dir = "rtl";

  /* 전환 단추는 지금 보던 화면 · 자리 그대로 언어만 바꾼다 */
  function langHref(l) {
    var s = location.search.replace(/([?&])lang=([\w-]*)(&|$)/, function (m, a, b, c) { return c ? a : ""; }).replace(/[?&]$/, "");
    return location.pathname + s + (s ? "&" : "?") + "lang=" + l + location.hash;
  }
  /* 언어 고르기: 지금 언어 이름을 적은 단추 하나 + 누르면 펴지는 목록(그 나라 말로 적음) */
  function picker(box) {
    var n = ON.filter(function (l) { return l !== "xx" || CODE === "xx"; });
    box.innerHTML = '<button type="button" class="tl-b" aria-expanded="false" aria-controls="tlList"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>' +
      '<b lang="' + root.lang + '">' + NAME[CODE] + '</b><svg class="tl-v" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<span class="tl-l' + (n.length > 6 ? " two" : "") + '" id="tlList" hidden>' + n.map(function (l) { return '<a data-lang="' + l + '" lang="' + l + '" hreflang="' + l + '"' + (l === CODE ? ' aria-current="true"' : "") + '>' + NAME[l] + '</a>'; }).join("") + '</span>';
    box.classList.add("tl-on");
    var b = box.firstChild, list = box.lastChild, as = [].slice.call(list.children);
    function open(v, back) { list.hidden = !v; b.setAttribute("aria-expanded", v ? "true" : "false"); if (!v && back) b.focus(); }
    b.addEventListener("click", function () { open(list.hidden); });
    as.forEach(function (a) {
      var l = a.getAttribute("data-lang"); a.setAttribute("href", langHref(l));
      a.addEventListener("click", function (e) {
        if (l === CODE) { e.preventDefault(); open(false, true); return; }
        save(l); a.setAttribute("href", langHref(l));
      });
    });
    box.addEventListener("keydown", function (e) {
      var k = e.key, i = as.indexOf(doc.activeElement);
      if (k === "Escape" && !list.hidden) { e.stopPropagation(); open(false, true); return; }
      if (k !== "ArrowDown" && k !== "ArrowUp" && k !== "Home" && k !== "End") return;
      e.preventDefault(); if (list.hidden) open(true);
      if (i < 0) i = ON.indexOf(CODE) < 0 ? 0 : n.indexOf(CODE);
      else i = k === "Home" ? 0 : k === "End" ? as.length - 1 : (i + (k === "ArrowDown" ? 1 : as.length - 1)) % as.length;
      as[i].focus();
    });
    doc.addEventListener("click", function (e) { if (!list.hidden && !box.contains(e.target)) open(false); });
    box.addEventListener("focusout", function (e) { if (e.relatedTarget && !box.contains(e.relatedTarget)) open(false); });
  }
  /* 메뉴 글이 긴 말에서: 한 줄에 안 들어가면 사이를 좁히고(nav-t), 그래도 넘치면 휴대폰처럼 접는다(nav-b) */
  function fitNav() {
    var w = doc.querySelector(".tnav-in"); if (!w) return;
    root.classList.remove("nav-t", "nav-b"); if (!w.clientWidth || window.innerWidth <= 1080) return;
    function over() { var e = doc.getElementById("navLinks"); return w.scrollWidth > w.clientWidth + 1 || !!e && e.offsetWidth > 0 && e.getBoundingClientRect().right > w.getBoundingClientRect().right - parseFloat(getComputedStyle(w).paddingRight) + 1; }
    if (over()) { root.classList.add("nav-t"); if (over()) root.classList.add("nav-b"); }
  }
  function ui() {
    [].forEach.call(doc.querySelectorAll(".tlang"), picker);
    fitNav(); window.addEventListener("resize", fitNav); window.addEventListener("load", fitNav);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitNav);
    var b = doc.getElementById("menuBtn"), n = doc.getElementById("navLinks");
    if (b && !doc.querySelector(".tjoin")) {   /* 12-25 공개 31: 접힌 메뉴에서도 늘 보이는 가입 단추 */
      var j = doc.createElement("a"), jp = "/signup?next=%2Ftrial"; j.className = "tjoin"; j.textContent = window.RL_T("가입");
      j.setAttribute("data-app", jp); j.setAttribute("href", String(window.APP_BASE || "").replace(/\/+$/, "") + jp); b.parentNode.insertBefore(j, b);
    }
    if (b && n) {
      b.addEventListener("click", function () { b.setAttribute("aria-expanded", n.classList.toggle("open") ? "true" : "false"); });
      n.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); } });
      /* 12-25 공개 32: 바깥을 누르거나 Esc 를 누르면 닫는다 */
      var shut = function () { if (!n.classList.contains("open")) return false; n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); return true; };
      doc.addEventListener("click", function (e) { if (!n.contains(e.target) && !b.contains(e.target)) shut(); });
      doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && shut()) b.focus(); });
    }
    /* 가입 · 요금제 화면은 주소가 다른 곳일 수 있어(저장된 선택을 못 읽음) 언어를 주소에 실어 보낸다. 그 화면이 모르는 말이면 영어로 */
    if (LANG === "en") [].forEach.call(doc.querySelectorAll("a[data-app]"), carry);
  }
  function carry(a) {
    var h = a.getAttribute("data-app"); if (!h || /[?&]lang=/.test(h)) return;
    var i = h.indexOf("#"), t = i < 0 ? "" : h.slice(i); if (i >= 0) h = h.slice(0, i);
    h += (h.indexOf("?") < 0 ? "?" : "&") + "lang=" + (APP_ON.indexOf(CODE) < 0 ? "en" : CODE) + t;
    a.setAttribute("data-app", h);
    a.setAttribute("href", String(window.APP_BASE || "").replace(/\/+$/, "") + h);
  }

  if (LANG !== "en") {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", ui); else ui();
    return;
  }

  /* ───────── 옮긴 화면(영어와 그 밖의 말) ───────── */
  var X = CODE !== "en";   /* 영어가 아닌 말: html.tr-on · html.l-<코드> 가 더 붙는다. 영어 화면 꼴(html.en)은 그대로 받는다 */
  root.classList.add("en", "en-wait"); if (X) root.classList.add("tr-on", "l-" + CODE);
  var shown = false;
  function show() { if (!shown) { shown = true; root.classList.remove("en-wait"); } }
  setTimeout(show, 4000);   /* 낱말표를 못 받아도 화면은 보인다 */
  doc.write('<script src="lang_' + CODE + '.js?v=' + V + '"><\/script>');   /* 고른 언어 하나만 받는다 */

  var HAN = /[\u3131-\u318e\uac00-\ud7a3]|%p/, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var INLINE = { B: 1, EM: 1, I: 1, SPAN: 1, A: 1, SMALL: 1, U: 1, BR: 1, STRONG: 1, CODE: 1, S: 1, SUB: 1, SUP: 1, svg: 1, LABEL: 1, TIME: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, IFRAME: 1 };
  var EN, NAMES, NRE, RULES, RATE = 1350, MISS = {};
  window.RL_MISS = MISS;
  /* 다른 말의 표(RL_PACK): d 번역 · f 번역이 아직 없어 영어로 두는 줄. ENG = 방금 찾은 줄이 영어인가(복수형 s · 1st 는 영어에서만 그린다) */
  var FB = {}, FR = [], ENG = !X, asked = false;
  window.RL_FB = {};

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
  function setup() {
    var P = X ? window.RL_PACK : window.RL_EN;
    EN = P || { d: {}, names: {}, r: [] };
    if (X) { FB = Object.assign({}, EN.f, window.RL_EN && RL_EN.d); if (window.RL_EN) { FR = RL_EN.r || []; EN.names = Object.assign({}, RL_EN.names, EN.names); } }
    NAMES = EN.names || {}; RULES = (EN.r || []).map(function (r) { return typeof r[0] === "string" ? [new RegExp(r[0]), r[1], r[2]] : r; });
    var ks = Object.keys(NAMES).sort(function (a, b) { return b.length - a.length; });
    NRE = ks.length ? "(?:" + ks.map(esc).join("|") + ")" : "(?!)";
    if (window.SITE_DATA && SITE_DATA.krw_per_usdt) RATE = SITE_DATA.krw_per_usdt;
    TOK = new RegExp(TOKSRC.replace("NAMES", NRE), "g");
  }
  /* 낱말표의 열쇠를 만들 때: 전략 이름 → $ · 날짜 → @ · 숫자 → # 로 바꿔, 숫자가 달라져도 같은 줄로 찾는다 */
  var TOK = null, TOKSRC = "(NAMES)|(\\d{4})년 (\\d{1,2})월 (\\d{1,2})일(?: (\\d{1,2}:\\d{2}))?|(\\d{4})-(\\d{2})-(\\d{2})(?:[ T](\\d{2}:\\d{2})(?::\\d{2})?)?|(20\\d{2})-(0[1-9]|1[0-2])(?![\\d-])|\\(([월화수목금토일])\\)|(\\d{1,2})월 (\\d{1,2})일(?: (\\d{1,2}:\\d{2}))?|(\\d{4})년 (\\d{1,2})월(?!간)|(\\d{1,2})월(?![간별])|(0\\d|1[0-2])-([0-2]\\d|3[01])(?: (\\d{2}:\\d{2})(?::\\d{2})?)?(?![\\d-]|[.,]\\d)|(\\d{1,2}:\\d{2}(?::\\d{2})?)|([+\\uff0b\\u2212-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\u2022{3})";
  /* 날짜는 그 나라 꼴로(브라우저의 Intl). 연도는 모두 서기, 숫자는 0-9 */
  var DF = {}, LOC = CODE === "xx" ? "de" : CODE;
  function df(k, o) { if (!DF[k]) { o.timeZone = "UTC"; try { DF[k] = new Intl.DateTimeFormat(LOC + "-u-ca-gregory-nu-latn", o); } catch (e) { DF[k] = new Intl.DateTimeFormat("en-US", o); } } return DF[k]; }
  function day(y, m, d, t) {
    var o = { month: "short" }; if (y) o.year = "numeric"; if (d) o.day = "numeric";
    return df((y ? "y" : "") + "m" + (d ? "d" : ""), o).format(new Date(Date.UTC(y || 2024, m - 1, d || 1))) + (t ? " " + t : "");
  }
  function week(w) { return df("w", { weekday: "short" }).format(new Date(Date.UTC(2024, 0, 1 + "월화수목금토일".indexOf(w)))); }
  function tok(s, T) {
    return s.replace(TOK, function (m, nm, y1, m1, d1, t1, y2, m2, d2, t2, y7, m7, wd, m3, d3, t3, y4, m4, m5, m6, d6, t6, tm, num) {
      if (nm) { T.n.push(NAMES[nm]); return "$"; }
      var v;
      if (X) v = y1 ? day(y1, m1, d1, t1) : y2 ? day(y2, m2, d2, t2) : y7 ? day(y7, m7) : wd ? "(" + week(wd) + ")" : m3 ? day(0, m3, d3, t3) : y4 ? day(y4, m4) : m5 ? day(0, m5) : m6 ? day(0, m6, d6, t6) : "";
      else if (y1) v = MON[m1 - 1] + " " + (+d1) + ", " + y1 + (t1 ? ", " + t1 : "");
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
      if (f === "krw") return sg + "\u2248 " + usd(v) + " (\u20a9" + comma(Math.abs(v)) + ")";   /* 12-25 공개 31: 달러를 앞에, 원을 뒤에 */
      if (f === "won") return sg + "\u20a9" + comma(Math.abs(v));
      if (f === "man" || f === "manw") return sg + "\u2248 " + usd(v * 1e4) + " (\u20a9" + comma(Math.abs(v) * 1e4) + ")";
      if (f === "eok") return sg + "\u20a9" + comma(Math.abs(v) * 1e8) + " (\u2248 " + usd(v * 1e8) + ")";
      if (f === "usd") return sg + usd(v * 1e4);
      if (f === "ten") return sg + comma(Math.abs(v) * 1e4);
      if (f === "abs") return comma(Math.abs(v), (String(raw).split(".")[1] || "").length);
      if (!ENG && (f === "s" || f === "es")) return ""; if (!ENG && f === "ord") return raw;
      if (f === "s") return Math.abs(v) === 1 ? "" : "s";
      if (f === "es") return Math.abs(v) === 1 ? "" : "es";
      var n = Math.abs(v) % 100, k = n % 10; return raw + (n > 10 && n < 14 ? "th" : k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th");
    }).replace(/#(\d+)/g, function (m, i) { return T.x[i - 1] === undefined ? m : T.x[i - 1]; })
      .replace(/@(\d+)(\.?)/g, function (m, i, p) { var v = T.d[i - 1]; return v === undefined ? m : X && p && /\.$/.test(v) ? v : v + p; })
      .replace(/\$(\d+)/g, function (m, i) { return T.n[i - 1] === undefined ? m : T.n[i - 1]; }).replace(/\ue000/g, "$").replace(/\u2248 ?([\u2212]?)\u2248 /g, "\u2248 $1").replace(/ ~ /g, " \u2013 ").replace(/ {2,}/g, " ");
  }
  function look(key) {
    ENG = !X;
    var v = EN.d[key]; if (v !== undefined) return v;
    for (var i = 0; i < RULES.length; i++) { var r = RULES[i]; if (r[0].test(key)) return key.replace(r[0], r[1]); }
    return X ? back(key) : null;
  }
  /* 다른 말에 없는 줄 → 영어. 영어 표는 그런 줄이 처음 나올 때 한 번만 받고, 받으면 화면을 다시 훑는다 */
  function back(key, part) {
    var v = FB[key]; if (v === undefined) { v = null; for (var i = 0; i < FR.length; i++) if ((!part || FR[i][2]) && FR[i][0].test(key)) { v = key.replace(FR[i][0], FR[i][1]); break; } }
    if (v !== null) { ENG = true; window.RL_FB[key] = 1; return v; }
    if (!asked && !part && /[\u3131-\u318e\uac00-\ud7a3]/.test(key) && key.indexOf(" \u00b7 ") < 0) { asked = true; setTimeout(ask, 0); }
    return null;
  }
  function ask() {
    if (window.RL_EN) return;
    var s = doc.createElement("script"); s.src = "lang_en.js?v=" + V;
    s.onload = function () { setup(); title(); walk(doc.body); cssText(); show(); }; doc.head.appendChild(s);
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
        if (X && !asked) { asked = true; setTimeout(ask, 0); }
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
  var LIT = /^\s*(?:\/ (?:month|year) \u00b7 \u20a9[\d,]+|From \u2248 US\$[\d,]+)\s*$/;
  /* CSS 로 그리는 한국어(::before · ::after 의 content)도 그 말로: 표에 'css:글'이 있으면 덮는 규칙을 하나 더 적는다. 그림 속 글은 how-*-<코드>.svg */
  function cssText() {
    if (!X) return;
    var out = [];
    function scan(rs, a, b) {
      [].forEach.call(rs, function (r) {
        if (r.cssRules && r.cssRules.length && !r.selectorText) { var h = r.conditionText || (r.media && r.media.mediaText); if (h && r.media) scan(r.cssRules, a + "@media " + h + "{", "}" + b); return; }
        var c = r.style && r.style.content; if (!c || !/[\uac00-\ud7a3]/.test(c) || c.charAt(0) !== '"' && c.charAt(0) !== "'") return;
        c = c.slice(1, -1); var k = c.trim(), v = EN.d["css:" + k]; if (v === undefined) v = EN.d[k]; if (v === undefined && EN.f) v = EN.f["css:" + k]; if (v === undefined) return;
        v = (/^\s/.test(c) ? " " : "") + v + (/\s$/.test(c) ? " " : "");
        out.push(a + r.selectorText.split(/,(?![^(]*\))/).map(function (s) { return "html.en.tr-on " + s.trim(); }).join(",") + "{content:" + JSON.stringify(v) + "}" + b);
      });
    }
    [].forEach.call(doc.styleSheets, function (s) { try { scan(s.cssRules, "", ""); } catch (e) {} });
    if (EN.svg) [1, 2, 3].forEach(function (i) { out.push("html.en.tr-on .how" + i + "{background-image:url(images/how-" + i + "-" + CODE + ".svg?v=" + V + ")}"); });
    var st = doc.getElementById("xlCss") || doc.head.appendChild(doc.createElement("style")); st.id = "xlCss"; st.textContent = out.join("\n");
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
      ENG = !X;
      if (en === undefined) { en = null; for (var i = 0; i < RULES.length; i++) if (RULES[i][2] && RULES[i][0].test(key)) { en = key.replace(RULES[i][0], RULES[i][1]); break; } if (en === null && X) en = back(key, 1); }
      if (en !== null) { build(el, fill(number(en), T), els); els.forEach(function (x) { attrs(x); if (HAN.test(x.textContent)) walk(x); }); return; }
      if (CHECK && /[\u3131-\u318e\uac00-\ud7a3]/.test(key)) PART[key] = 1;
    }
    for (var c = el.firstChild, nx; c; c = nx) {
      nx = c.nextSibling;
      if (c.nodeType === 1) walk(c);
      else if (X && c.nodeType === 3 && LIT.test(c.nodeValue)) {   /* 화면 코드가 영어로 그리는 요금 글: 열쇠 앞에 en: 을 붙여 찾는다 */
        var lt = { x: [], d: [], n: [] }, lk = EN.d["en:" + tok(norm(c.nodeValue), lt)];
        if (lk !== undefined) { ENG = false; c.nodeValue = (/^\s/.test(c.nodeValue) ? " " : "") + fill(number(lk), lt); }
      }
      else if (c.nodeType === 3 && need(c.nodeValue)) {
        var s = c.nodeValue, r = one(s);
        if (X && r !== null && c.parentElement.ownerSVGElement) svgFit(c.parentElement);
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
  /* 이용 안내(약관 · 개인정보 · 위험 고지)를 옮긴 말로 볼 때 맨 위 한 줄 */
  function svgFit(t) {   /* 그래프 속 글이 길어져 그림 밖으로 나가면 안으로 들이고, 그림보다 길면 줄인다 */
    requestAnimationFrame(function () {
      try {
        t = t.closest("text") || t; var s = t.ownerSVGElement; if (!s) return;
        var a = t.getBoundingClientRect(), b = s.getBoundingClientRect(), k = t.getScreenCTM().a || 1, w = b.width - 4; if (!a.width || b.width < 160) return;
        if (a.width > w) { t.setAttribute("textLength", w / k); t.setAttribute("lengthAdjust", "spacingAndGlyphs"); a = t.getBoundingClientRect(); }
        var d = a.left < b.left ? b.left + 2 - a.left : a.right > b.right ? b.right - 2 - a.right : 0; if (d) t.setAttribute("dx", d / k + (parseFloat(t.getAttribute("dx")) || 0));
      } catch (e) {}
    });
  }
  function policyNote() {
    if (!/\/policy(\.html)?$/.test(location.pathname)) return;
    var m = doc.querySelector("main"); if (!m || doc.querySelector(".tr-note")) return;
    var p = doc.createElement("p"); p.className = "tr-note"; p.textContent = "이 글은 편의를 위한 번역이며 한국어 원문이 기준입니다."; m.insertBefore(p, m.firstChild);
  }
  function start() {
    setup();
    window.RL_T = function (s) { var r = one(String(s)); return r === null ? s : r; };
    title();
    /* 화면이 자료를 다시 읽고 제목을 새로 쓰면(날짜별 기록) 그때마다 다시 옮긴다 */
    var tt = doc.querySelector("title"); if (tt) new MutationObserver(title).observe(tt, { childList: true, characterData: true, subtree: true });
    var md = doc.querySelector('meta[name="description"]'); if (md && HAN.test(md.content)) md.content = RL_T(md.content);
    policyNote(); walk(doc.body); cssText(); ui(); show();
    if (X) { if (!window.RL_PACK) { asked = true; ask(); } window.addEventListener("load", cssText); }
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
