// ===== 소통란: 방명록 =====
const member = initPage("talk");

// 13-1 getElementById: 입력 요소 찾아두기
const form = document.getElementById("talkForm");
const nickInput = document.getElementById("nickname");
const contentInput = document.getElementById("content");

// 13-1 textContent: 관리자 인사말 표시 (비어 있으면 기본 문구)
function renderGreeting() {
  const custom = (member.greeting || "").trim();
  document.getElementById("greeting").textContent =
    custom ||
    "👋 " +
      member.name +
      "의 페이지에 와 주셔서 고마워요! 응원이나 질문을 편하게 남겨 주세요.";
}
renderGreeting();

// 13-1 createElement/appendChild/innerHTML: 방명록 목록 그리기
function renderComments() {
  const list = document.getElementById("commentList");
  list.innerHTML = "";
  // 관리자가 승인한 글만 보여 줌 (배열 filter)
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

// 13-2 oninput + this.value: 입력할 때마다 글자 수 표시 (마우스 붙여넣기 포함)
contentInput.oninput = function () {
  document.getElementById("charCount").textContent =
    this.value.length + " / " + this.maxLength;
};

// 13-2 onkeydown + e.key + preventDefault: Enter 로 등록, Shift+Enter 는 줄바꿈
contentInput.onkeydown = function (e) {
  if (e.isComposing) return; // 한글 조합 중 Enter 는 무시
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
};

let sending = false; // 보내는 중인지 (같은 글이 두 번 등록되지 않게)

// 13-2 onsubmit + preventDefault: 기본 전송을 막고 검사 후 서버로 보냄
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
  // fetch(수업 외): 글 하나만 서버에 추가 (승인 전까지는 안 보임)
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

// socket.io on 수신(수업) + Promise(수업 외): 수락·숨김·삭제 저장 시 새로고침 없이 갱신
// 서버 emit("guestbook:refresh") → 여기 on → 서버에서 다시 받아 그림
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
