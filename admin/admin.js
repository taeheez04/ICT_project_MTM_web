// ===== 숨은 관리자 페이지: 인증 + Sanitize + CRUD =====
let data = loadData();
let currentId = getMemberId();
let isMaster = false;

document.getElementById("loginTarget").textContent =
  "대상: " + data[currentId].name + " (멤버 또는 마스터 비밀번호)";

// [AI] 입력값 정리: HTML 태그 형태(<...>)만 지우고 앞뒤 공백 제거
// 예전에는 ' " ; 까지 지워 "I'm" 같은 정상 문장이 바뀌는 문제가 있었음.
// 화면에 출력할 때는 escapeHTML() 로 한 번 더 막으므로 XSS 는 이중 방어.
function sanitize(str) {
  return String(str)
    .replace(/<[^>]*>/g, "")
    .trim();
}

// [AI] 비밀번호 3회 틀리면 30초 잠금
const MAX_TRY = 3;
const LOCK_SEC = 30;
let failCount = 0;
let locked = false;

// [이벤트] onsubmit: 비밀번호 확인
document.getElementById("loginForm").onsubmit = function (e) {
  e.preventDefault();
  const warn = document.getElementById("loginWarn");
  if (locked) {
    warn.textContent = "잠시 잠겨 있어요. 조금 뒤 다시 시도하세요.";
    return;
  }
  const pw = document.getElementById("pwInput").value;
  if (pw === MASTER_PASSWORD) {
    isMaster = true;
  } else if (pw !== data[currentId].password) {
    failCount++;
    warn.textContent =
      "비밀번호가 틀렸습니다. (" + failCount + "/" + MAX_TRY + ")";
    if (failCount >= MAX_TRY) lockLogin();
    return;
  }
  document.getElementById("loginWrap").classList.add("hidden");
  document.getElementById("panel").classList.remove("hidden");
  setupMemberSelect();
  renderAll();
};

// [AI] [BOM] setTimeout / clearTimeout: 일정 시간 로그인 잠금
function lockLogin() {
  locked = true;
  const btn = document.querySelector("#loginForm button");
  btn.disabled = true;
  document.getElementById("loginWarn").textContent =
    MAX_TRY + "회 틀려서 " + LOCK_SEC + "초 동안 잠깁니다.";
  setTimeout(function () {
    locked = false;
    failCount = 0;
    btn.disabled = false;
    document.getElementById("loginWarn").textContent = "다시 입력하세요.";
  }, LOCK_SEC * 1000);
}

// 마스터 로그인 시 멤버 전환 가능
function setupMemberSelect() {
  if (!isMaster) return;
  const sel = document.getElementById("memberSelect");
  sel.classList.remove("hidden");
  for (const id of ["1", "2", "3"]) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = data[id].name;
    if (id === currentId) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.onchange = function () {
    currentId = this.value;
    renderAll();
  };
}

function renderAll() {
  const m = data[currentId];
  document.documentElement.style.setProperty("--member", m.color);
  document.getElementById("adminName").textContent =
    m.name + (isMaster ? " (MASTER)" : "");
  document.getElementById("introInput").value = m.oneLineIntro; // GET
  renderGoals();
  renderComments();
  renderEditIndex(); // [AI]
  if (typeof renderMore === "function") renderMore(); // [AI] admin-more.js
}

// PUT: 한 줄 소개 수정
document.getElementById("introSave").addEventListener("click", function () {
  const v = sanitize(document.getElementById("introInput").value);
  if (!v) return alert("내용을 입력하세요.");
  data[currentId].oneLineIntro = v;
  saveData(data);
  alert("저장되었습니다.");
});

// 목표 목록 (DELETE 는 removeChild 로 화면에서도 제거)
function renderGoals() {
  const ul = document.getElementById("goalAdminList");
  ul.innerHTML = "";
  data[currentId].goals.forEach(function (g) {
    const li = document.createElement("li");

    // [AI] 달성 여부 체크 (PUT)
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = g.checked;
    check.title = "달성 여부";
    check.onchange = function () {
      g.checked = this.checked;
      saveData(data);
    };
    li.appendChild(check);

    const label = document.createElement("span");
    label.innerHTML =
      "[" +
      escapeHTML(g.term) +
      "] " +
      escapeHTML(g.text) +
      " · " +
      escapeHTML(g.targetDate);
    li.appendChild(label);

    // [AI] 목표 수정 (PUT): [BOM] prompt() 로 새 내용 입력
    const edit = document.createElement("button");
    edit.className = "pixel-btn";
    edit.textContent = "수정";
    edit.onclick = function () {
      const text = prompt("목표 내용", g.text);
      if (text === null) return; // 취소
      const date = prompt("목표 날짜 (YYYY-MM-DD)", g.targetDate);
      if (date === null) return;
      if (!sanitize(text) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        alert("내용과 날짜(예: 2027-06-01)를 올바르게 입력하세요.");
        return;
      }
      g.text = sanitize(text);
      g.targetDate = date;
      saveData(data);
      renderGoals();
    };
    li.appendChild(edit);

    const del = document.createElement("button");
    del.className = "pixel-btn danger";
    del.textContent = "삭제";
    del.onclick = function () {
      // [AI] 삭제 전 확인 (댓글 삭제와 통일)
      if (!confirm("이 목표를 삭제할까요?")) return;
      data[currentId].goals = data[currentId].goals.filter(function (x) {
        return x.id !== g.id;
      });
      saveData(data);
      ul.removeChild(this.parentElement); // [DOM] removeChild + parentElement
    };
    li.appendChild(del);
    ul.appendChild(li);
  });
}

// POST: 목표 추가
document.getElementById("goalAdd").addEventListener("click", function () {
  const text = sanitize(document.getElementById("goalText").value);
  const date = document.getElementById("goalDate").value;
  if (!text || !date) return alert("목표 내용과 날짜를 입력하세요.");
  data[currentId].goals.push({
    id: "g" + Date.now(),
    term: document.getElementById("goalTerm").value,
    text: text,
    targetDate: date,
    checked: false
  });
  saveData(data);
  document.getElementById("goalText").value = "";
  renderGoals();
});

// 방명록: 대댓글 POST / 삭제 DELETE
function renderComments() {
  const ul = document.getElementById("commentAdminList");
  ul.innerHTML = "";
  const m = data[currentId];
  m.guestbook.forEach(function (c) {
    const li = document.createElement("li");
    li.innerHTML =
      "<span><b>" +
      escapeHTML(c.nickname) +
      "</b>: " +
      escapeHTML(c.content) +
      " <small class='muted'>(" +
      escapeHTML(c.createdAt || "") +
      (c.isHidden ? " · 숨김" : "") +
      " · 답글 " +
      c.replies.length +
      ")</small></span>";

    const replyInput = document.createElement("input");
    replyInput.placeholder = "대댓글";
    const replyBtn = document.createElement("button");
    replyBtn.className = "pixel-btn";
    replyBtn.textContent = "답글";
    replyBtn.onclick = function () {
      const v = sanitize(replyInput.value);
      if (!v) return;
      c.replies.push({
        author: m.name,
        content: v,
        createdAt: new Date().toLocaleString()
      });
      saveData(data);
      renderComments();
    };
    const del = document.createElement("button");
    del.className = "pixel-btn danger";
    del.textContent = "삭제";
    del.onclick = function () {
      if (!confirm("이 댓글을 영구 삭제할까요?")) return;
      m.guestbook = m.guestbook.filter(function (x) {
        return x.id !== c.id;
      });
      saveData(data);
      ul.removeChild(this.parentElement);
    };
    // [AI] 소통란 숨김/보이기 (소통란의 숨기기 버튼과 같은 isHidden 값)
    const hide = document.createElement("button");
    hide.className = "pixel-btn";
    hide.textContent = c.isHidden ? "보이기" : "숨기기";
    hide.onclick = function () {
      c.isHidden = !c.isHidden;
      if (safeSave()) renderComments();
    };

    // [AI] 대댓글 개별 삭제
    const replyBox = document.createElement("div");
    replyBox.className = "reply-admin";
    c.replies.forEach(function (r, i) {
      const row = document.createElement("div");
      row.textContent = "↳ " + r.author + ": " + r.content + " ";
      const x = document.createElement("button");
      x.className = "pixel-btn danger";
      x.textContent = "x";
      x.onclick = function () {
        if (!confirm("이 답글을 삭제할까요?")) return;
        c.replies.splice(i, 1);
        if (safeSave()) renderComments();
      };
      row.appendChild(x);
      replyBox.appendChild(row);
    });

    li.appendChild(replyBox);
    li.appendChild(replyInput);
    li.appendChild(replyBtn);
    li.appendChild(hide);
    li.appendChild(del);
    ul.appendChild(li);
  });
}

// ---------- [AI] 소개·미래 내용 수정 (PUT) ----------
// 수정할 대상(editTarget)과 몇 번째 항목(editIndex)을 고르면
// 해당 데이터의 칸들을 입력창으로 만들어 보여줌

// 대상별로 어떤 칸을 수정할지 정의 (배열 + 객체)
const EDIT_FIELDS = {
  story: [
    ["stage", "시기"],
    ["year", "연도"],
    ["title", "제목"],
    ["desc", "내용"]
  ],
  food: [
    ["title", "이름"],
    ["desc", "설명"],
    ["img", "이미지 경로"]
  ],
  music: [
    ["title", "이름"],
    ["desc", "설명"],
    ["img", "이미지 경로"]
  ],
  hobby: [
    ["title", "이름"],
    ["desc", "설명"],
    ["img", "이미지 경로"]
  ],
  deep: [
    ["frontTitle", "앞면 제목"],
    ["frontText", "앞면 내용"],
    ["backTitle", "뒷면 제목"],
    ["backText", "뒷면 내용"]
  ],
  vision: [
    ["job", "직업"],
    ["location", "사는 곳"],
    ["routine", "하루 일과"],
    ["letterToSelf", "미래의 나에게 편지"]
  ]
};

// 선택한 대상의 실제 데이터 배열 찾기
function getEditList(target) {
  const m = data[currentId];
  if (target === "story") return m.story;
  if (target === "deep") return m.deep;
  if (target === "vision") return [m.futureVision.businessCard];
  return m.favorites[target]; // food / music / hobby
}

// 두 번째 select(몇 번째 항목) 채우기
function renderEditIndex() {
  const target = document.getElementById("editTarget").value;
  const sel = document.getElementById("editIndex");
  sel.innerHTML = "";
  getEditList(target).forEach(function (item, i) {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent =
      i + 1 + ". " + (item.title || item.frontTitle || item.job || "");
    sel.appendChild(opt);
  });
  renderEditFields();
}

// 입력칸 만들기
function renderEditFields() {
  const target = document.getElementById("editTarget").value;
  const index = Number(document.getElementById("editIndex").value);
  const item = getEditList(target)[index];
  const box = document.getElementById("editFields");
  box.innerHTML = "";
  EDIT_FIELDS[target].forEach(function (f) {
    const label = document.createElement("label");
    label.textContent = f[1];
    const input = document.createElement(
      f[0] === "desc" || f[0] === "letterToSelf" ? "textarea" : "input"
    );
    input.dataset.key = f[0];
    input.value = item[f[0]] || "";
    label.appendChild(input);
    box.appendChild(label);
    // [AI] 이미지 칸이면 사진 올리기 도구 붙이기 (admin-more.js)
    if (f[0] === "img") addPhotoTools(box, input);
  });
}

// [이벤트] onchange: 대상·항목을 바꾸면 입력칸 다시 그리기
document.getElementById("editTarget").onchange = renderEditIndex;
document.getElementById("editIndex").onchange = renderEditFields;

document.getElementById("editSave").addEventListener("click", function () {
  const target = document.getElementById("editTarget").value;
  const index = Number(document.getElementById("editIndex").value);
  const item = getEditList(target)[index];
  const inputs = document
    .getElementById("editFields")
    .querySelectorAll("input, textarea");
  for (const input of inputs) {
    // [AI] 업로드한 사진(dataset.photo)이 있으면 그 값을 우선 사용
    item[input.dataset.key] = sanitize(input.dataset.photo || input.value);
  }
  if (!safeSave()) return;
  renderEditIndex();
  alert("저장되었습니다.");
});

// 데이터 초기화
document.getElementById("resetBtn").addEventListener("click", function () {
  if (!confirm("모든 데이터를 초기값으로 되돌릴까요?")) return;
  data = resetData();
  renderAll();
});
