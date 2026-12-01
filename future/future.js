// ===== 미래 설계: 체크리스트 EXP, D-Day, 10년 후 명함 =====
const page = initPage("future");
const data = page.data;
const member = page.member;

// ---------- 1. 목표 체크리스트 ----------
// Date 객체로 D-Day 계산
function calcDday(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diff > 0) return "D-" + diff;
  if (diff === 0) return "D-DAY";
  return "D+" + Math.abs(diff);
}

function updateExp() {
  // [DOM] getElementsByTagName
  const boxes = document.getElementsByTagName("input");
  let total = 0,
    checked = 0;
  for (const b of boxes) {
    if (b.type !== "checkbox") continue; // 라디오(기간 필터)는 세지 않음
    total++;
    if (b.checked) checked++;
  }
  const percent = total ? Math.round((checked / total) * 100) : 0;
  document.getElementById("expText").innerHTML = percent;
  document.getElementById("expFill").style.width = percent + "%";
}

function renderGoals() {
  const ul = document.getElementById("goalList");
  ul.innerHTML = "";
  member.goals.forEach(function (g) {
    const li = document.createElement("li");
    if (g.checked) li.className = "done";
    li.dataset.term = g.term; // [AI] 기간 필터에서 사용
    // [AI] 방문자는 보기만: disabled 체크박스 (체크는 관리자 페이지에서만)
    li.innerHTML =
      '<input type="checkbox" disabled tabindex="-1"' +
      (g.checked ? " checked" : "") +
      ' title="달성 체크는 관리자 페이지에서만 할 수 있어요">' +
      '<span class="term">[' +
      escapeHTML(g.term) +
      "]</span>" +
      '<span class="goal-text">' +
      escapeHTML(g.text) +
      "</span>" +
      '<span class="dday">' +
      calcDday(g.targetDate) +
      "</span>";
    // [AI] [이벤트] onclick + preventDefault: 개발자 도구로 disabled 를
    // 풀어도 체크 상태가 바뀌지 않게 막음. 이 페이지는 저장(saveData)도
    // 하지 않으므로 방문자가 목표 달성 여부를 바꿀 수 없음
    li.querySelector("input").onclick = function (e) {
      e.preventDefault();
    };
    ul.appendChild(li);
  });
  updateExp();
}

// [AI] [이벤트] 라디오 버튼 onchange + checked: 선택한 기간만 보여주기
// (목록에서 지우지 않고 숨기기만 해서 EXP 는 전체 기준으로 유지)
function setupTermFilter() {
  const radios = document.getElementsByName("term");
  for (const r of radios) {
    r.onchange = applyTermFilter;
  }
}

function applyTermFilter() {
  let selected = "전체";
  const radios = document.getElementsByName("term");
  for (const r of radios) {
    if (r.checked) selected = r.value;
  }
  const items = document.getElementById("goalList").children;
  for (const li of items) {
    const show = selected === "전체" || li.dataset.term === selected;
    li.style.display = show ? "" : "none";
  }
}

// ---------- 2. 10년 후 명함 ----------
// [AI] 연도 슬라이더(오른쪽으로 밀어 연도 바꾸기)는 삭제 → 명함은 2036 한 장
function renderCard() {
  const card = member.futureVision.businessCard;
  document.getElementById("bizYear").innerHTML = "2036";
  document.getElementById("bizName").innerHTML = escapeHTML(member.name);
  document.getElementById("bizJob").innerHTML = escapeHTML(card.job);
  document.getElementById("bizLocation").innerHTML =
    "📍 " + escapeHTML(card.location);
  document.getElementById("bizRoutine").innerHTML =
    "⏰ " + escapeHTML(card.routine);
  document.getElementById("letterText").innerHTML = escapeHTML(
    card.letterToSelf
  );
}

// ---------- 3. 명함 인쇄 ----------
// [BOM] window.print() + onbeforeprint / onafterprint
document.getElementById("printBtn").addEventListener("click", function () {
  window.print();
});
window.onbeforeprint = function () {
  document.querySelector(".watermark").style.display = "block";
};
window.onafterprint = function () {
  document.querySelector(".watermark").style.display = "none";
};

// [AI] [BOM] window.open() 으로 명함 팝업 + 팝업 안 window.close()
// 팝업 내용은 [DOM] document.write() 로 작성
document.getElementById("popupBtn").addEventListener("click", function () {
  const win = window.open("", "bizPopup", "width=440,height=320");
  if (!win) {
    document.getElementById("popupMsg").textContent =
      "팝업이 차단되었어요. 브라우저에서 팝업을 허용해 주세요.";
    return;
  }
  const c = member.futureVision.businessCard;
  win.document.open();
  win.document.write(
    "<!DOCTYPE html><html><head><meta charset='UTF-8'>" +
      "<title>" +
      escapeHTML(member.name) +
      " · 2036 명함</title>" +
      "</head><body style='margin:0;padding:20px;font-family:monospace;" +
      "background:#1a1c2c'>"
  );
  win.document.write(
    "<div style='background:#f4f4f4;border:4px solid #000;" +
      "box-shadow:6px 6px 0 " +
      member.color +
      ";padding:20px'>" +
      "<p style='color:" +
      member.color +
      ";font-weight:bold'>2036</p>" +
      "<h2>" +
      escapeHTML(member.name) +
      "</h2>" +
      "<p>" +
      escapeHTML(c.job) +
      "</p>" +
      "<p>📍 " +
      escapeHTML(c.location) +
      "</p>" +
      "<p>⏰ " +
      escapeHTML(c.routine) +
      "</p></div>"
  );
  win.document.write(
    "<p><button onclick='window.close()'>닫기</button></p>" + "</body></html>"
  );
  win.document.close();
});

renderGoals();
setupTermFilter(); // [AI]
renderCard();
