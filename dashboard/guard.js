// 대시보드 잠금: 마스터로 로그인한 탭에서만 열림 (발표용 잠금, 보안 기능 아님)
// sessionStorage(수업 외) · 13-1 createElement·innerHTML
(function () {
  if (sessionStorage.getItem("mtmMaster") === "1") {
    const s = document.createElement("script");
    s.src = "dashboard.js";
    document.body.appendChild(s);
    return;
  }
  // 권한 없음 안내
  document.querySelector(".container").innerHTML =
    '<h1 class="section-title">MTM SYSTEM DASHBOARD</h1>' +
    '<p class="pixel-box" style="padding:16px">🔒 마스터 관리자만 볼 수 있어요.</p>' +
    '<p style="margin-top:24px">' +
    '<a class="pixel-btn" href="../main/main.html?skip=1">◀ 메인으로</a></p>';
})();
