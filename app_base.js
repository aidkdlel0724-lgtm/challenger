/* 룰로그 가입 · 결제 · 신청 단추가 가리킬 서비스 주소 — 이 한 줄만 바꾼다(12-20).
   - 서비스 서버가 이 사이트를 같이 내보낼 때는 서버가 이 줄을 ""(같은 사이트)로 바꿔 내보낸다(web/site_pages.py).
   - GitHub Pages 사본은 이 파일 값 그대로: 지금은 이 PC 시험 실행, 개시 날 "https://rulelog.kr".
   단추는 HTML에 data-app="/길" 로만 적고, 아래가 APP_BASE + 길 로 바꾼다. */
window.APP_BASE = "http://127.0.0.1:8766";
(function () {
  function fix() {
    var base = String(window.APP_BASE || "").replace(/\/+$/, "");
    var els = document.querySelectorAll("[data-app]");
    for (var i = 0; i < els.length; i++) els[i].setAttribute("href", base + els[i].getAttribute("data-app"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fix);
  else fix();
})();
