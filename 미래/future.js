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
  const boxes = document.getElementsByTagName("input"); // [DOM] getElementsByTagName
  let total = 0, checked = 0;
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
    li.innerHTML =
      '<input type="checkbox"' + (g.checked ? " checked" : "") + ">" +
      '<span class="term">[' + escapeHTML(g.term) + "]</span>" +
      '<span class="goal-text">' + escapeHTML(g.text) + "</span>" +
      '<span class="dday">' + calcDday(g.targetDate) + "</span>";
    // [이벤트] onchange + checked: 체크 시 EXP 실시간 계산 및 저장
    li.querySelector("input").onchange = function () {
      g.checked = this.checked;
      this.parentElement.classList.toggle("done", this.checked);
      saveData(data);
      updateExp();
    };
    ul.appendChild(li);
  });
  updateExp();
}

// ---------- 2. 연도 슬라이더 ----------
function getMilestone(year) {
  const ms = member.futureVision.milestones;
  let text = "";
  for (const y of Object.keys(ms).sort()) {
    if (Number(y) <= year) text = ms[y];
  }
  return text;
}

function setupSlider() {
  const slider = document.getElementById("yearSlider");
  // [이벤트] oninput: 슬라이더 움직일 때마다 텍스트 변경
  slider.oninput = function () {
    const year = Number(this.value);
    document.getElementById("yearText").innerHTML = year;
    document.getElementById("milestoneText").innerHTML = "▶ " + escapeHTML(getMilestone(year));
    document.getElementById("bizYear").innerHTML = year;
  };
  slider.oninput();
}

function renderCard() {
  const card = member.futureVision.businessCard;
  document.getElementById("bizName").innerHTML = escapeHTML(member.name);
  document.getElementById("bizJob").innerHTML = escapeHTML(card.job);
  document.getElementById("bizLocation").innerHTML = "📍 " + escapeHTML(card.location);
  document.getElementById("bizRoutine").innerHTML = "⏰ " + escapeHTML(card.routine);
  document.getElementById("letterText").innerHTML = escapeHTML(card.letterToSelf);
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

renderGoals();
setupSlider();
renderCard();
