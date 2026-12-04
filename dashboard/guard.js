// [수업확장] sessionStorage(수업 외) 확인 + 13-1 createElement('script')
// [AI] 대시보드 잠금: hideonweb 에서 마스터(0000)로 로그인한 탭에서만 열림
// 확인되면 dashboard.js 를 불러오고, 아니면 안내만 보여 줌
// (브라우저 안에서 하는 확인이라 발표용 잠금 수준이며, 보안 기능은 아님)
(function () {
  let ok = false;
  try {
    ok = sessionStorage.getItem("mtmMaster") === "1";
  } catch (e) {
    ok = false;
  }
  if (ok) {
    const s = document.createElement("script");
    s.src = "dashboard.js";
    document.body.appendChild(s);
    return;
  }
  // [수업적용] 13-1 createElement/textContent/style: 권한 없음 안내
  const box = document.querySelector(".container");
  box.innerHTML = "";
  const title = document.createElement("h1");
  title.className = "section-title";
  title.textContent = "▲ MTM SYSTEM DASHBOARD";
  const msg = document.createElement("p");
  msg.className = "pixel-box";
  msg.style.padding = "16px";
  msg.textContent =
    "🔒 마스터(0000) 관리자만 볼 수 있어요. " +
    "hideonweb 에서 0000 으로 로그인한 뒤 오른쪽 위 버튼으로 들어오세요.";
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
