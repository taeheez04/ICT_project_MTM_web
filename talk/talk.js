// ===== 소통란: 방명록 + 4대 방어 기능 =====
const page = initPage("talk");
const data = page.data;
const member = page.member;

const COOLDOWN_SEC = 10;
const badWords = ["바보", "멍청이", "욕설"]; // 금칙어 예시
// [AI] 마지막 작성 시각을 localStorage 에도 보관 → 새로고침해도 쿨타임 유지
const LAST_POST_KEY = "mtmLastPost";
let lastPostTime = Number(localStorage.getItem(LAST_POST_KEY)) || 0;
let cooldownTimer = null;

const form = document.getElementById("talkForm");
const nickInput = document.getElementById("nickname");
const contentInput = document.getElementById("content");
const nickWarn = document.getElementById("nickWarn");

function nowString() {
  const d = new Date();
  const p = function (n) {
    return String(n).padStart(2, "0");
  };
  return (
    d.getFullYear() +
    "-" +
    p(d.getMonth() + 1) +
    "-" +
    p(d.getDate()) +
    " " +
    p(d.getHours()) +
    ":" +
    p(d.getMinutes())
  );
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
  member.guestbook
    .slice()
    .reverse()
    .forEach(function (c) {
      const li = document.createElement("li");
      li.className = "pixel-box comment";

      const head = document.createElement("div");
      head.className = "comment-head";
      head.innerHTML =
        '<span class="nick">' +
        escapeHTML(c.nickname) +
        "</span>" +
        '<span class="time">' +
        escapeHTML(c.createdAt) +
        "</span>";

      // 숨김 토글 버튼
      const hideBtn = document.createElement("button");
      hideBtn.className = "pixel-btn small-btn";
      hideBtn.textContent = c.isHidden ? "보이기" : "숨기기";
      hideBtn.addEventListener("click", function (e) {
        e.stopPropagation(); // 이벤트 버블링 방지
        c.isHidden = !c.isHidden;
        saveData(data).catch(function (err) {
          // [AI] 서버(공유) 저장 실패 시 처리 안 된 오류가 나지 않게
          console.warn("[MTM] 저장 실패:", err.message);
        });
        renderComments();
      });
      head.appendChild(hideBtn);

      const body = document.createElement("p");
      body.className = "comment-body" + (c.isHidden ? " hidden-msg" : "");
      body.textContent = c.isHidden ? "숨겨진 메시지입니다." : c.content;

      li.appendChild(head);
      li.appendChild(body);

      if (c.replies && c.replies.length && !c.isHidden) {
        // [AI] 답글 개수 표시
        const count = document.createElement("span");
        count.className = "reply-count";
        count.textContent = "💬 답글 " + c.replies.length;
        head.insertBefore(count, hideBtn);

        const ul = document.createElement("ul");
        ul.className = "replies";
        c.replies.forEach(function (r) {
          const rli = document.createElement("li");
          rli.innerHTML =
            '↳ <span class="author">' +
            escapeHTML(r.author) +
            "</span>: " +
            escapeHTML(r.content);
          ul.appendChild(rli);
        });
        li.appendChild(ul);

        // [AI] [이벤트] 댓글(li) 클릭 시 답글 접기/펼치기
        // 숨기기 버튼의 stopPropagation() 덕분에 버튼을 눌러도
        // 이 리스너까지 이벤트가 올라오지 않음 (버블링 차단)
        li.addEventListener("click", function () {
          ul.classList.toggle("closed");
        });
      }
      list.appendChild(li);
    });
}

// [AI] [이벤트] onfocus: 닉네임 칸에 들어가면 안내 (onblur 와 짝)
nickInput.onfocus = function () {
  nickWarn.textContent = "";
  this.placeholder = "닉네임 (12자까지, 필수)";
};

// [AI] [이벤트] onkeyup: 입력할 때마다 글자 수 표시
contentInput.onkeyup = function () {
  document.getElementById("charCount").textContent =
    this.value.length + " / " + this.maxLength;
};

// [이벤트] onblur: 닉네임 미입력 경고
nickInput.onblur = function () {
  nickWarn.textContent =
    this.value.trim() === ""
      ? "⚠ 닉네임을 입력해야 댓글을 남길 수 있어요."
      : "";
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
  // [AI] 저장 실패 시 방금 넣은 글을 빼고, 입력한 내용은 지우지 않음
  if (!saveLocal(data)) {
    member.guestbook.pop();
    return;
  }
  // 서버(공유) 저장 실패는 글쓰기를 막지 않고 콘솔에만 남김
  pushRemote(data).catch(function (err) {
    console.warn("[MTM] 서버 저장 실패:", err.message);
  });
  lastPostTime = Date.now();
  localStorage.setItem(LAST_POST_KEY, String(lastPostTime)); // [AI]
  startCooldown();
  contentInput.value = "";
  contentInput.onkeyup(); // [AI] 글자 수 0 으로 갱신
  renderComments();
};

renderComments();
// [AI] 새로고침 직후에도 남은 쿨타임이 있으면 이어서 표시
if (Date.now() - lastPostTime < COOLDOWN_SEC * 1000) startCooldown();
// [AI] 채팅 링크에 현재 멤버 id 붙이기 ([BOM] location)
document.getElementById("chatLink").href =
  "http://localhost:5000/?id=" + member.id;
