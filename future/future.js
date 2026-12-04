// ===== Future =====
const member = initPage("future").member;

// ---------- 1. 목표 리스트 ----------
// jQuery자료 new Date(): 목표일까지 D-day 계산
function calcDday(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diff > 0) return "D-" + diff;
  if (diff === 0) return "D-DAY";
  return "D+" + Math.abs(diff);
}

// 13-1 textContent + style.width: 달성한 목표 비율로 EXP 게이지 채우기
function updateExp() {
  const total = member.goals.length;
  const checked = member.goals.filter(function (g) {
    return g.checked;
  }).length;
  const percent = total ? Math.round((checked / total) * 100) : 0;
  document.getElementById("expText").textContent = percent;
  document.getElementById("expFill").style.width = percent + "%";
}

// 13-1 createElement/innerHTML/appendChild: 목표 목록 그리기
function renderGoals() {
  const ul = document.getElementById("goalList");
  member.goals.forEach(function (g) {
    const li = document.createElement("li");
    if (g.checked) li.className = "done";
    li.dataset.term = g.term; // 기간 필터에서 사용
    li.innerHTML =
      '<span class="term">[' +
      escapeHTML(g.term) +
      "]</span>" +
      '<span class="goal-text">' +
      escapeHTML(g.text) +
      "</span>" +
      '<span class="dday">' +
      calcDday(g.targetDate) +
      "</span>";
    ul.appendChild(li);
  });
  updateExp();
}

// 13-2 라디오 onchange + getElementsByName: 기간 필터 연결
function setupTermFilter() {
  const radios = document.getElementsByName("term");
  for (const r of radios) {
    r.onchange = applyTermFilter;
  }
}

// 13-2 라디오 checked + 13-1 style.display: 기간 밖 목표 숨김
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

// ---------- 2. 나에게 편지 ----------
// 13-1 getElementById + textContent: 편지 내용 채우기
function renderLetter() {
  const text = member.futureVision.letterToSelf;
  document.getElementById("letterText").textContent = text;
}

renderGoals();
setupTermFilter();
renderLetter();
