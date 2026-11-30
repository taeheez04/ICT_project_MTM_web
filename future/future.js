// ===== 미래 설계: 체크리스트 EXP, D-Day, 연도 슬라이더, 명함 인쇄 =====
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
    if (b.type !== "checkbox") continue;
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
    li.innerHTML =
      '<input type="checkbox"' +
      (g.checked ? " checked" : "") +
      ">" +
      '<span class="term">[' +
      escapeHTML(g.term) +
      "]</span>" +
      '<span class="goal-text">' +
      escapeHTML(g.text) +
      "</span>" +
      '<span class="dday">' +
      calcDday(g.targetDate) +
      "</span>";
    // [이벤트] onchange + checked: 체크 시 EXP 실시간 계산 및 저장
    li.querySelector("input").onchange = function () {
      g.checked = this.checked;
      this.parentElement.classList.toggle("done", this.checked);
      saveData(data).catch(function (err) {
        // [AI] 서버(공유) 저장 실패 시 처리 안 된 오류가 나지 않게
        console.warn("[MTM] 저장 실패:", err.message);
      });
      updateExp();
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

// ---------- 2. 연도 슬라이더 ----------
function getMilestone(year) {
  const ms = member.futureVision.milestones;
  let text = "";
  const years = Object.keys(ms).sort();
  for (const y of years) {
    if (Number(y) <= year) text = ms[y];
  }
  // [AI] 관리자에서 앞 연도를 지워 해당 문구가 없으면 가장 이른 문구 사용
  if (!text && years.length) text = ms[years[0]];
  return text;
}

function setupSlider() {
  const slider = document.getElementById("yearSlider");
  // [이벤트] oninput: 슬라이더 움직일 때마다 텍스트 변경
  slider.oninput = function () {
    const year = Number(this.value);
    document.getElementById("yearText").innerHTML = year;
    document.getElementById("milestoneText").innerHTML =
      "▶ " + escapeHTML(getMilestone(year));
    document.getElementById("bizYear").innerHTML = year;
    updateCardForYear(year); // [AI]
  };
  slider.oninput();
}

// [AI] 슬라이더 연도에 따라 명함 내용도 변경
// - data.js 에 futureVision.cardByYear["2030"] = { job, location }
//   를 넣으면 그 값을 사용 (선택 사항)
// - 없으면 마지막 해(2036)는 businessCard, 그 전은 마일스톤 문구
function updateCardForYear(year) {
  const fv = member.futureVision;
  const max = Number(document.getElementById("yearSlider").max);
  const card = fv.businessCard;
  let job = card.job;
  let location = card.location;
  if (fv.cardByYear && fv.cardByYear[year]) {
    job = fv.cardByYear[year].job || job;
    location = fv.cardByYear[year].location || location;
  } else if (year < max) {
    job = getMilestone(year);
  }
  document.getElementById("bizJob").innerHTML = escapeHTML(job);
  document.getElementById("bizLocation").innerHTML =
    "📍 " + escapeHTML(location);
}

function renderCard() {
  const card = member.futureVision.businessCard;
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
// [AI] 명함 기본값을 먼저 그린 뒤 슬라이더가 연도에 맞게 덮어쓰도록 순서 변경
renderCard();
setupSlider();
