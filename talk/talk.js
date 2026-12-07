// ===== 소통란: 방명록 =====
const member = initPage("talk");

const form = document.getElementById("talkForm");
const nickInput = document.getElementById("nickname");
const contentInput = document.getElementById("content");

// 인사 문구 표시 (비어 있으면 기본 문구)
function renderGreeting() {
  const custom = (member.greeting || "").trim();
  document.getElementById("greeting").textContent =
    custom ||
    "👋 " +
      member.name +
      "의 페이지에 와 주셔서 고마워요! 응원이나 질문을 편하게 남겨 주세요.";
}
renderGreeting();

// 방명록 목록 그리기 (최신 글이 위)
function renderComments() {
  const list = document.getElementById("commentList");
  list.innerHTML = "";
  // 수락된 글만 표시
  const shown = member.guestbook.filter(function (c) {
    return c.status !== "pending";
  });
  if (!shown.length) {
    list.innerHTML = '<li class="muted">아직 게시된 글이 없어요.</li>';
  }
  shown
    .slice()
    .reverse()
    .forEach(function (c) {
      const li = document.createElement("li");
      li.className = "pixel-box comment";

      const nick = document.createElement("span");
      nick.className = "nick";
      nick.textContent = c.nickname;

      const body = document.createElement("p");
      body.className = "comment-body" + (c.isHidden ? " hidden-msg" : "");
      body.textContent = c.isHidden ? "숨겨진 메시지예요." : c.content;

      li.appendChild(nick);
      li.appendChild(body);

      if (c.replies && c.replies.length && !c.isHidden) {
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
      }
      list.appendChild(li);
    });
}

// 글자 수 표시
contentInput.oninput = function () {
  document.getElementById("charCount").textContent =
    this.value.length + " / " + this.maxLength;
};

// Enter 로 등록, Shift+Enter 는 줄바꿈
contentInput.onkeydown = function (e) {
  if (e.isComposing) return; // 한글 조합 중 Enter 는 무시
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
};

let sending = false; // 보내는 중인지 (같은 글이 두 번 등록되지 않게)

// 글 등록: 빈 칸 검사 후 서버로 전송
form.onsubmit = function (e) {
  e.preventDefault();
  if (sending) return;
  const nick = nickInput.value.trim();
  const content = contentInput.value.trim();

  // 닉네임·내용이 비어 있으면 그 칸으로 이동하고 등록하지 않음
  if (nick === "") {
    nickInput.focus();
    return;
  }
  if (content === "") {
    contentInput.focus();
    return;
  }
  const msg = document.getElementById("postMsg");
  sending = true;
  // 서버에 글 추가 (수락 전까지는 안 보임)
  fetch(REMOTE_BASE + "/" + member.id + "/guestbook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname: nick, content: content })
  })
    .then(readJSON)
    .then(function () {
      msg.textContent = "✅ 접수됐어요! 관리자가 승인하면 보여요.";
      contentInput.value = "";
      contentInput.oninput(); // 글자 수 0 으로 갱신
    })
    .catch(function () {
      msg.textContent = "⚠️ 등록하지 못했어요. 잠시 후 다시 시도해 주세요.";
    })
    .then(function () {
      sending = false;
    });
};

renderComments();

// 관리자가 저장하면 새로고침 없이 목록 갱신
connectSocket(["talk-" + member.id]).then(function (s) {
  s.on("guestbook:refresh", function () {
    syncMember(member.id)
      .then(function (fresh) {
        member.guestbook = fresh.guestbook; // 같은 member 객체를 갱신
        member.greeting = fresh.greeting;
        renderGreeting();
        renderComments();
      })
      .catch(function (err) {
        console.warn("[MTM] 새 목록을 받지 못했어요:", err.message);
      });
  });
});
