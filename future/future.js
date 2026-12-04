// ===== 미래 설계: 체크리스트 EXP, D-Day, 10년 후 명함 =====
const page = initPage("future");
const member = page.member;

// [수업적용] jQuery자료 new Date(): 목표일까지 D-day 계산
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

// [수업적용] 13-1 getElementsByTagName + 13-2 checkbox.checked: EXP 게이지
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
  document.getElementById("expText").textContent = percent;
  document.getElementById("expFill").style.width = percent + "%";
}

// [수업적용] 13-1 createElement/innerHTML/appendChild: 목표 목록 그리기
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

// [수업적용] 13-2 라디오 onchange + getElementsByName: 기간 필터 연결
// [AI] [이벤트] 라디오 버튼 onchange + checked: 선택한 기간만 보여주기
// (목록에서 지우지 않고 숨기기만 해서 EXP 는 전체 기준으로 유지)
function setupTermFilter() {
  const radios = document.getElementsByName("term");
  for (const r of radios) {
    r.onchange = applyTermFilter;
  }
}

// [수업적용] 13-2 라디오 checked + 13-1 style.display: 기간 밖 목표 숨김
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

// [수업적용] 13-1 getElementById + textContent: 명함 정보 채우기
// ---------- 2. 10년 후 명함 ----------
function renderCard() {
  const card = member.futureVision.businessCard;
  document.getElementById("bizName").textContent = member.name;
  document.getElementById("bizJob").textContent = card.job;
  document.getElementById("bizAffiliation").textContent = card.affiliation
    ? "🏢 " + card.affiliation
    : "";
  document.getElementById("bizPhone").textContent = card.phone
    ? "☎ " + card.phone
    : "";
}

// [수업적용] 13-1 getElementById + textContent: 편지 내용 채우기
// [AI] 편지는 명함 그리기와 따로 처리 (명함이 바뀌어도 편지는 영향 없음)
function renderLetter() {
  const text = member.futureVision.businessCard.letterToSelf;
  document.getElementById("letterText").textContent = text;
}

// ---------- 3. 명함 저장하기 ----------
// [AI] 명함을 <canvas> 에 그려서 PNG 파일로 내 컴퓨터에 저장
// (화면의 명함과 같은 모양: 이름·직무·소속·전화번호)

// [수업외] Canvas measureText(수업 외): 명함 글자 줄바꿈 계산
// 글자를 칸 너비에 맞춰 줄 나누기 (한글은 글자 단위로 끊음)
function wrapText(ctx, text, maxW) {
  const lines = [];
  let line = "";
  for (const ch of String(text)) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  lines.push(line);
  return lines;
}

// [수업외] Canvas 2D API(수업 외): 명함을 그림으로 그리기
// 명함 그림을 만들어 canvas 로 돌려줌
function drawCardCanvas() {
  const c = member.futureVision.businessCard;
  const SCALE = 2; // 2배 크기로 그려 선명하게
  const W = 340; // 명함 너비 (화면과 같은 비율)
  const PAD = 24; // 테두리 4 + 안쪽 여백 20
  const MARGIN = 16; // 그림 바깥 여백 (그림자 포함)
  const FONT = "Galmuri11, Galmuri9, monospace";
  const rows = [
    { text: member.name, font: "bold 21px " + FONT, color: "#000", lh: 34 },
    { text: c.job, font: "16px " + FONT, color: "#000", lh: 26 },
    { text: c.affiliation ? "🏢 " + c.affiliation : "", font: "14px " + FONT, color: "#555", lh: 24 },
    { text: c.phone ? "☎ " + c.phone : "", font: "14px " + FONT, color: "#555", lh: 24 }
  ].filter(function (r) {
    return r.text !== "";
  });

  // 1단계: 줄 나누기로 필요한 높이 계산
  const measure = document.createElement("canvas").getContext("2d");
  let textH = 0;
  rows.forEach(function (r) {
    measure.font = r.font;
    r.lines = wrapText(measure, r.text, W - PAD * 2);
    textH += r.lines.length * r.lh;
  });
  const H = Math.max(200, textH + PAD * 2);

  // 2단계: 그리기
  const canvas = document.createElement("canvas");
  canvas.width = (W + 6 + MARGIN * 2) * SCALE;
  canvas.height = (H + 6 + MARGIN * 2) * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = "#1a1c2c"; // 사이트 배경색
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = member.color; // 그림자
  ctx.fillRect(MARGIN + 6, MARGIN + 6, W, H);
  ctx.fillStyle = "#f4f4f4"; // 명함 바탕
  ctx.fillRect(MARGIN, MARGIN, W, H);
  ctx.strokeStyle = "#000"; // 테두리 4px (안쪽으로)
  ctx.lineWidth = 4;
  ctx.strokeRect(MARGIN + 2, MARGIN + 2, W - 4, H - 4);

  ctx.textBaseline = "middle";
  let y = MARGIN + PAD;
  rows.forEach(function (r) {
    ctx.font = r.font;
    ctx.fillStyle = r.color;
    r.lines.forEach(function (line) {
      ctx.fillText(line, MARGIN + PAD, y + r.lh / 2);
      y += r.lh;
    });
  });
  return canvas;
}

// [수업확장] 13-2 click 등록 + Promise·Blob 다운로드(수업 외): 명함 저장
// [BOM] [이벤트] click → 폰트가 준비된 뒤 그려서 파일로 내려받기
document.getElementById("saveBtn").addEventListener("click", function () {
  const msg = document.getElementById("saveMsg");
  Promise.all([
    document.fonts.load("16px Galmuri11"),
    document.fonts.load("bold 16px Galmuri11")
  ])
    .catch(function () {}) // 폰트가 없어도 기본 글꼴로 계속
    .then(function () {
      drawCardCanvas().toBlob(function (blob) {
        if (!blob) {
          msg.textContent = "저장하지 못했어요. 다시 눌러 주세요.";
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "MTM_" + member.name + "_10년후_명함.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
          URL.revokeObjectURL(url);
        }, 1000);
        msg.textContent = "✅ 명함을 내 컴퓨터에 저장했어요. (다운로드 폴더)";
      }, "image/png");
    });
});

renderGoals();
setupTermFilter(); // [AI]
renderCard();
renderLetter(); // [AI]
