// 대시보드 잠금: 마스터로 로그인한 탭에서만 열림 (발표용 잠금, 보안 기능 아님)
// sessionStorage(수업 외) · 13-1 createElement
(function () {
  if (sessionStorage.getItem("mtmMaster") === "1") {
    const s = document.createElement("script");
    s.src = "dashboard.js";
    document.body.appendChild(s);
    return;
  }
  // 권한 없음 안내
  const box = document.querySelector(".container");
  box.innerHTML = "";
  const title = document.createElement("h1");
  title.className = "section-title";
  title.textContent = "MTM SYSTEM DASHBOARD";
  const msg = document.createElement("p");
  msg.className = "pixel-box";
  msg.style.padding = "16px";
  msg.textContent = "🔒 마스터 관리자만 볼 수 있어요.";
  const back = document.createElement("a");
  back.className = "pixel-btn";
  back.href = "../main/main.html?skip=1";
  back.textContent = "◀ 메인으로";
  const p = document.createElement("p");
  p.style.marginTop = "24px";
  p.appendChild(back);
  box.appendChild(title);
  box.appendChild(msg);
  box.appendChild(p);
})();
