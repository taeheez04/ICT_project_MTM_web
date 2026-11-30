// ===== 숨은 관리자 페이지: 인증 + Sanitize + CRUD =====
let data = loadData();
let currentId = getMemberId();
let isMaster = false;

document.getElementById("loginTarget").textContent = "대상: " + data[currentId].name + " (멤버 또는 마스터 비밀번호)";

// 입력값 Sanitize: < > ' " ; -- 등 위험 문자 제거/치환
function sanitize(str) {
  return String(str)
    .replace(/--/g, "")
    .replace(/;/g, "")
    .replace(/[<>]/g, "")
    .replace(/['"]/g, "")
    .trim();
}

// [이벤트] onsubmit: 비밀번호 확인
document.getElementById("loginForm").onsubmit = function (e) {
  e.preventDefault();
  const pw = document.getElementById("pwInput").value;
  if (pw === MASTER_PASSWORD) {
    isMaster = true;
  } else if (pw !== data[currentId].password) {
    document.getElementById("loginWarn").textContent = "비밀번호가 틀렸습니다.";
    return;
  }
  document.getElementById("loginWrap").classList.add("hidden");
  document.getElementById("panel").classList.remove("hidden");
  setupMemberSelect();
  renderAll();
};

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
  document.getElementById("adminName").textContent = m.name + (isMaster ? " (MASTER)" : "");
  document.getElementById("introInput").value = m.oneLineIntro; // GET
  renderGoals();
  renderComments();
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
    li.innerHTML = "<span>[" + escapeHTML(g.term) + "] " + escapeHTML(g.text) + " · " + escapeHTML(g.targetDate) + "</span>";
    const del = document.createElement("button");
    del.className = "pixel-btn danger";
    del.textContent = "삭제";
    del.onclick = function () {
      data[currentId].goals = data[currentId].goals.filter(function (x) { return x.id !== g.id; });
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
    li.innerHTML = "<span><b>" + escapeHTML(c.nickname) + "</b>: " + escapeHTML(c.content) +
      " <small class='muted'>(답글 " + c.replies.length + ")</small></span>";

    const replyInput = document.createElement("input");
    replyInput.placeholder = "대댓글";
    const replyBtn = document.createElement("button");
    replyBtn.className = "pixel-btn";
    replyBtn.textContent = "답글";
    replyBtn.onclick = function () {
      const v = sanitize(replyInput.value);
      if (!v) return;
      c.replies.push({ author: m.name, content: v, createdAt: new Date().toLocaleString() });
      saveData(data);
      renderComments();
    };
    const del = document.createElement("button");
    del.className = "pixel-btn danger";
    del.textContent = "삭제";
    del.onclick = function () {
      if (!confirm("이 댓글을 영구 삭제할까요?")) return;
      m.guestbook = m.guestbook.filter(function (x) { return x.id !== c.id; });
      saveData(data);
      ul.removeChild(this.parentElement);
    };
    li.appendChild(replyInput);
    li.appendChild(replyBtn);
    li.appendChild(del);
    ul.appendChild(li);
  });
}

// 데이터 초기화
document.getElementById("resetBtn").addEventListener("click", function () {
  if (!confirm("모든 데이터를 초기값으로 되돌릴까요?")) return;
  data = resetData();
  renderAll();
});
