// [AI] MTM 소통란 실시간 채팅 (클라이언트)
// 수업 실습: 클라이언트 emit → 서버 on → 서버 emit → 클라이언트 on

const socket = io(); // socket.io 서버에 연결

// ---------- DOM 요소 ----------
const chatList = document.querySelector(".chatting-list");
const chatInput = document.querySelector(".chatting-input");
const sendButton = document.querySelector(".send-button");
const nickname = document.getElementById("nickname");
const chatWarn = document.getElementById("chatWarn");

// ---------- 상태 ----------
const COOLDOWN_SEC = 10;
let room = getRoomFromURL(); // 지금 보고 있는 멤버 방
let isOwner = false; // 당사자 모드 여부
let replyTo = null; // 답글 대상 { id, nickname }
let lastSend = 0; // 화면에서 미리 막는 도배 방지용 (최종 검사는 서버)
const items = {}; // 메시지 id → 화면의 li (숨김 갱신용)

// [BOM] location.search 로 ?id= 읽기 (기존 웹과 같은 방식)
function getRoomFromURL() {
  const id = new URLSearchParams(location.search).get("id");
  return ["1", "2", "3"].includes(id) ? id : "1";
}

// ---------- 방(멤버) 탭 ----------
function renderTabs() {
  const tabs = document.getElementById("roomTabs");
  tabs.innerHTML = "";
  for (const id of ["1", "2", "3"]) {
    const m = initialMembersData[id]; // common/data.js
    const btn = document.createElement("button");
    btn.className = "pixel-btn" + (id === room ? " active" : "");
    btn.textContent = m.name;
    btn.addEventListener("click", function () {
      changeRoom(id);
    });
    tabs.appendChild(btn);
  }
  const member = initialMembersData[room];
  document.getElementById("roomName").textContent = member.name;
  document.documentElement.style.setProperty("--member", member.color);
  document.title = "MTM · " + member.name + " · chat";
}

function changeRoom(id) {
  room = id;
  setOwner(false); // 다른 멤버 방에서는 당사자 모드 해제
  cancelReply();
  renderTabs();
  socket.emit("join", { room: room });
}

// ---------- 메시지 그리기 ----------
function renderMessage(m) {
  const li = document.createElement("li");
  li.className = "msg" + (m.isOwner ? " owner" : "");

  const meta = document.createElement("div");
  meta.className = "meta";
  const nick = document.createElement("span");
  nick.className = "nick";
  nick.textContent = (m.isOwner ? "★ " : "") + m.nickname;
  const time = document.createElement("span");
  time.textContent = m.createdAt;
  meta.appendChild(nick);
  meta.appendChild(time);

  // 답글 버튼 (누구나) / 숨김 버튼 (당사자만)
  const replyBtn = document.createElement("button");
  replyBtn.className = "act";
  replyBtn.textContent = "답글";
  replyBtn.addEventListener("click", function () {
    startReply(m);
  });
  meta.appendChild(replyBtn);
  if (isOwner) {
    const hideBtn = document.createElement("button");
    hideBtn.className = "act";
    hideBtn.textContent = m.hidden ? "보이기" : "숨기기";
    hideBtn.addEventListener("click", function () {
      socket.emit("toggle-hidden", { id: m.id });
    });
    meta.appendChild(hideBtn);
  }
  li.appendChild(meta);

  if (m.replyTo) {
    const quote = document.createElement("p");
    quote.className = "quote";
    quote.textContent = "↳ " + m.replyTo.nickname + " 님에게";
    li.appendChild(quote);
  }

  const body = document.createElement("p");
  body.className = "body";
  // 남이 쓴 글은 textContent 로만 넣어서 태그가 실행되지 않게 (XSS 방지)
  body.textContent = m.hidden ? "숨겨진 메시지입니다." : m.text;
  if (m.hidden) li.classList.add("hidden-msg");
  li.appendChild(body);
  return li;
}

function addMessage(m) {
  const li = renderMessage(m);
  items[m.id] = li;
  chatList.appendChild(li);
  scrollToBottom();
}

// 새 메시지가 오면 목록 맨 아래로
function scrollToBottom() {
  const box = document.querySelector(".display-container");
  box.scrollTop = box.scrollHeight;
}

// ---------- 답글 ----------
function startReply(m) {
  replyTo = { id: m.id, nickname: m.nickname };
  document.getElementById("replyTarget").textContent = m.nickname;
  document.getElementById("replyBar").classList.remove("hidden");
  chatInput.focus();
}
function cancelReply() {
  replyTo = null;
  document.getElementById("replyBar").classList.add("hidden");
}
document.getElementById("replyCancel").addEventListener("click", cancelReply);

// ---------- 보내기 ----------
function send() {
  const text = chatInput.value.trim();
  // 화면에서 먼저 검사 (서버도 같은 검사를 다시 함)
  if (!isOwner && nickname.value.trim() === "") {
    chatWarn.textContent = "⚠ 닉네임을 입력해야 채팅할 수 있어요.";
    nickname.focus();
    return;
  }
  if (text === "") {
    chatWarn.textContent = "내용을 입력해 주세요.";
    chatInput.focus();
    return;
  }
  const wait = COOLDOWN_SEC * 1000 - (Date.now() - lastSend);
  if (!isOwner && wait > 0) {
    chatWarn.textContent =
      "도배 방지: " + Math.ceil(wait / 1000) + "초 뒤에 써 주세요.";
    return;
  }
  chatWarn.textContent = "";
  socket.emit("chatting", {
    nickname: nickname.value,
    text: text,
    replyTo: replyTo ? replyTo.id : null
  });
  lastSend = Date.now();
  chatInput.value = "";
  updateCount();
  cancelReply();
}

sendButton.addEventListener("click", send);
// [이벤트] onkeydown: Enter 로 전송
chatInput.onkeydown = function (e) {
  if (e.key === "Enter" && !e.isComposing) send();
};
// [이벤트] onkeyup: 글자 수
chatInput.onkeyup = updateCount;
function updateCount() {
  document.getElementById("charCount").textContent =
    chatInput.value.length + " / " + chatInput.maxLength;
}
// [이벤트] onblur: 닉네임 비었으면 경고
nickname.onblur = function () {
  chatWarn.textContent =
    this.value.trim() === "" && !isOwner
      ? "⚠ 닉네임을 입력해야 채팅할 수 있어요."
      : "";
};

// ---------- 당사자 모드 ----------
document.getElementById("ownerForm").onsubmit = function (e) {
  e.preventDefault();
  const pw = document.getElementById("ownerPw");
  // 세 번째 인자(함수)는 서버가 결과를 돌려주는 응답(ack)
  socket.emit("owner-login", { password: pw.value }, function (res) {
    pw.value = "";
    if (res.ok) {
      setOwner(true);
      // 같은 방에 다시 join → 이전 대화를 받아 숨김 버튼까지 다시 그림
      socket.emit("join", { room: room });
    } else {
      chatWarn.textContent = "당사자 비밀번호가 틀렸습니다.";
    }
  });
};

function setOwner(on) {
  isOwner = on;
  document.getElementById("ownerBadge").classList.toggle("hidden", !on);
  document.getElementById("ownerForm").classList.toggle("hidden", on);
  nickname.disabled = on; // 당사자는 멤버 이름으로 자동 표시
}

// ---------- 서버 → 클라이언트 ----------
socket.on("connect", function () {
  document.getElementById("status").textContent = "● 연결됨";
  socket.emit("join", { room: room });
});
socket.on("disconnect", function () {
  document.getElementById("status").textContent =
    "○ 연결 끊김 (서버가 꺼졌는지 확인)";
});

// 방에 들어가면 이전 대화 전체
socket.on("history", function (list) {
  chatList.innerHTML = "";
  for (const key in items) delete items[key];
  list.forEach(addMessage);
});

// 새 메시지
socket.on("chatting", addMessage);

// 숨김 상태가 바뀐 메시지만 다시 그림
socket.on("updated", function (m) {
  const old = items[m.id];
  if (!old) return;
  const li = renderMessage(m);
  chatList.replaceChild(li, old);
  items[m.id] = li;
});

// 서버에서 거부한 이유
socket.on("chat-error", function (msg) {
  chatWarn.textContent = msg;
});

renderTabs();
