// ===== 소통란: 방명록 + 4대 방어 기능 =====
const page = initPage("talk");
const data = page.data;
const member = page.member;

const COOLDOWN_SEC = 10;
const badWords = ["바보", "멍청이", "욕설"]; // 금칙어 예시
let lastPostTime = 0;
let cooldownTimer = null;

const form = document.getElementById("talkForm");
const nickInput = document.getElementById("nickname");
const contentInput = document.getElementById("content");
const nickWarn = document.getElementById("nickWarn");

function nowString() {
  const d = new Date();
  const p = function (n) { return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

// 금칙어 필터: 포함되면 *** 로 치환
function filterBadWords(text) {
  let result = text;
  for (const w of badWords) {
    result = result.split(w).join("*".repeat(w.length));
  }
  return result;
}

// [DOM] createElement / appendChild 로 댓글 렌더링
function renderComments() {
  const list = document.getElementById("commentList");
  list.innerHTML = "";
  member.guestbook.slice().reverse().forEach(function (c) {
    const li = document.createElement("li");
    li.className = "pixel-box comment";

    const head = document.createElement("div");
    head.className = "comment-head";
    head.innerHTML =
      '<span class="nick">' + escapeHTML(c.nickname) + "</span>" +
      '<span class="time">' + escapeHTML(c.createdAt) + "</span>";

    // 숨김 토글 버튼
    const hideBtn = document.createElement("button");
    hideBtn.className = "pixel-btn small-btn";
    hideBtn.textContent = c.isHidden ? "보이기" : "숨기기";
    hideBtn.addEventListener("click", function (e) {
      e.stopPropagation(); // 이벤트 버블링 방지
      c.isHidden = !c.isHidden;
      saveData(data);
      renderComments();
    });
    head.appendChild(hideBtn);

    const body = document.createElement("p");
    body.className = "comment-body" + (c.isHidden ? " hidden-msg" : "");
    body.textContent = c.isHidden ? "숨겨진 메시지입니다." : c.content;

    li.appendChild(head);
    li.appendChild(body);

    if (c.replies && c.replies.length && !c.isHidden) {
      const ul = document.createElement("ul");
      ul.className = "replies";
      c.replies.forEach(function (r) {
        const rli = document.createElement("li");
        rli.innerHTML = '↳ <span class="author">' + escapeHTML(r.author) + "</span>: " + escapeHTML(r.content);
        ul.appendChild(rli);
      });
      li.appendChild(ul);
    }
    list.appendChild(li);
  });
}

// [이벤트] onblur: 닉네임 미입력 경고
nickInput.onblur = function () {
  nickWarn.textContent = this.value.trim() === "" ? "⚠ 닉네임을 입력해야 댓글을 남길 수 있어요." : "";
};

// [이벤트] onkeydown: Enter 로 등록, Shift+Enter 는 줄바꿈
contentInput.onkeydown = function (e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
};

// [BOM] setInterval 로 쿨타임 남은 시간 표시
function startCooldown() {
  clearInterval(cooldownTimer);
  const label = document.getElementById("cooldownText");
  cooldownTimer = setInterval(function () {
    const left = COOLDOWN_SEC - Math.floor((Date.now() - lastPostTime) / 1000);
    if (left <= 0) {
      clearInterval(cooldownTimer);
      label.textContent = "";
    } else {
      label.textContent = "쿨타임 " + left + "초";
    }
  }, 200);
}

// [이벤트] onsubmit + preventDefault: 폼 기본 전송 막고 검사
form.onsubmit = function (e) {
  e.preventDefault();
  const nick = nickInput.value.trim();
  const content = contentInput.value;

  if (nick === "") {
    nickWarn.textContent = "⚠ 닉네임을 입력해야 댓글을 남길 수 있어요.";
    nickInput.focus(); // 포커스 강제 이동
    return;
  }
  // 1) 빈 글 금지
  if (content.trim() === "") {
    alert("내용을 입력해 주세요.");
    contentInput.focus();
    return;
  }
  // 2) 도배 방지 (10초 쿨타임)
  if (Date.now() - lastPostTime < COOLDOWN_SEC * 1000) {
    alert("도배 방지: 잠시 후 다시 작성해 주세요.");
    return;
  }
  // 3) 금칙어 필터
  member.guestbook.push({
    id: "c" + Date.now(),
    nickname: filterBadWords(nick),
    content: filterBadWords(content.trim()),
    createdAt: nowString(),
    isHidden: false,
    replies: []
  });
  saveData(data);
  lastPostTime = Date.now();
  startCooldown();
  contentInput.value = "";
  renderComments();
};

renderComments();
