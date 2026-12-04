// ===== 소통란: 방명록 + 4대 방어 기능 =====
const page = initPage("talk");
const data = page.data;
const member = page.member;

// [수업적용] 기본문법 배열: 도배 방지 쿨타임 초, 금칙어 목록
const COOLDOWN_SEC = 10;
const badWords = ["바보", "멍청이", "욕설"]; // 금칙어 예시
// [수업외] localStorage(수업 외): 마지막 작성 시각 기억
// [AI] 마지막 작성 시각을 localStorage 에도 보관 → 새로고침해도 쿨타임 유지
const LAST_POST_KEY = "mtmLastPost";
let lastPostTime = Number(localStorage.getItem(LAST_POST_KEY)) || 0;
let cooldownTimer = null;

// [수업외] localStorage + try/catch(수업 외): 내가 쓴 글 목록 복원
// [AI] 내가 쓴 글 id 목록 → 수락 전이라도 '내 글'은 대기 중으로 보여 줌
const MY_POSTS_KEY = "mtmMyPosts";
let myPosts = [];
try {
  myPosts = JSON.parse(localStorage.getItem(MY_POSTS_KEY)) || [];
} catch (e) {
  myPosts = [];
}
let socket = null; // 파일 서버가 켜져 있을 때만 연결 (실시간 알림)

// [수업적용] 13-1 getElementById: 입력 요소 찾아두기
const form = document.getElementById("talkForm");
const nickInput = document.getElementById("nickname");
const contentInput = document.getElementById("content");
const nickWarn = document.getElementById("nickWarn");

// [수업적용] 13-1 textContent: 관리자 인사말 표시
// [AI] 인사 문구: 주인이 적어 둔 것, 비어 있으면 기본 문구 (textContent 로 안전하게)
function renderGreeting() {
  const custom = (member.greeting || "").trim();
  document.getElementById("greeting").textContent =
    custom ||
    "👋 " +
      member.name +
      "의 페이지에 와 주셔서 고마워요! 응원이나 질문을 편하게 남겨 주세요.";
}
renderGreeting();

// [수업적용] 기본문법 문자열 split/join/repeat: 금칙어를 ***로 바꿈
// 금칙어 필터: 포함되면 *** 로 치환
function filterBadWords(text) {
  let result = text;
  for (const w of badWords) {
    result = result.split(w).join("*".repeat(w.length));
  }
  return result;
}

// [수업적용] 13-1 createElement/appendChild/innerHTML: 방명록 목록 그리기
// [DOM] createElement / appendChild 로 방명록 렌더링
function renderComments() {
  const list = document.getElementById("commentList");
  list.innerHTML = "";
  // [AI] 수락된 글 + (수락 전인) 내가 쓴 글만 보여 줌 (배열 filter)
  const shown = member.guestbook.filter(function (c) {
    return c.status !== "pending" || myPosts.includes(c.id);
  });
  if (!shown.length) {
    list.innerHTML = '<li class="muted">아직 게시된 글이 없어요.</li>';
  }
  shown
    .slice()
    .reverse()
    .forEach(function (c) {
      const li = document.createElement("li");
      const pending = c.status === "pending";
      li.className = "pixel-box comment" + (pending ? " pending" : "");

      const head = document.createElement("div");
      head.className = "comment-head";
      head.innerHTML =
        '<span class="nick">' +
        escapeHTML(c.nickname) +
        "</span>" +
        '<span class="time">' +
        escapeHTML(c.createdAt) +
        "</span>";

      // [AI] 수락 전 내 글: '수락 대기' 표시
      if (pending) {
        const badge = document.createElement("span");
        badge.className = "pending-badge";
        badge.textContent = "수락 대기 · 나만 보여요";
        head.appendChild(badge);
      }

      const body = document.createElement("p");
      body.className = "comment-body" + (c.isHidden ? " hidden-msg" : "");
      body.textContent = c.isHidden ? "숨겨진 메시지예요." : c.content;

      li.appendChild(head);
      li.appendChild(body);

      if (c.replies && c.replies.length && !c.isHidden) {
        // [AI] 답글 개수 표시
        const count = document.createElement("span");
        count.className = "reply-count";
        count.textContent = "💬 답글 " + c.replies.length;
        head.appendChild(count);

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

        // [수업확장] 13-2 click 등록 + classList.toggle(수업 외): 답글 접기·펼치기
        // [AI] [이벤트] 글(li) 클릭 시 답글 접기/펼치기
        li.addEventListener("click", function () {
          ul.classList.toggle("closed");
        });
      }
      list.appendChild(li);
    });
}

// [수업적용] 13-2 onfocus + this: 닉네임 칸 선택 시 안내 지움
// [AI] [이벤트] onfocus: 닉네임 칸에 들어가면 안내 (onblur 와 짝)
nickInput.onfocus = function () {
  nickWarn.textContent = "";
  this.placeholder = "닉네임 (12자까지, 필수)";
};

// [수업적용] 13-2 onkeyup + this.value: 입력할 때마다 글자 수 표시
// [AI] [이벤트] onkeyup: 입력할 때마다 글자 수 표시
contentInput.onkeyup = function () {
  document.getElementById("charCount").textContent =
    this.value.length + " / " + this.maxLength;
};

// [수업적용] 13-2 onblur: 닉네임을 비우고 나가면 경고
// [이벤트] onblur: 닉네임 미입력 경고
nickInput.onblur = function () {
  nickWarn.textContent =
    this.value.trim() === ""
      ? "⚠ 닉네임을 입력해야 글을 남길 수 있어요."
      : "";
};

// [수업적용] 13-2 onkeydown + e.key + preventDefault: Enter로 등록
// [이벤트] onkeydown: Enter 로 등록, Shift+Enter 는 줄바꿈
contentInput.onkeydown = function (e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
};

// [수업적용] 13-3 BOM setInterval/clearInterval: 남은 쿨타임 표시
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

// [수업확장] 13-2 onsubmit + preventDefault + socket.emit, 저장은 수업 외
// [이벤트] onsubmit + preventDefault: 폼 기본 전송 막고 검사
form.onsubmit = function (e) {
  e.preventDefault();
  const nick = nickInput.value.trim();
  const content = contentInput.value;

  if (nick === "") {
    nickWarn.textContent = "⚠ 닉네임을 입력해야 글을 남길 수 있어요.";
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
  const post = {
    id: "c" + Date.now(),
    nickname: filterBadWords(nick),
    content: filterBadWords(content.trim()),
    createdAt: nowString(),
    isHidden: false,
    status: "pending", // [AI] 주인이 수락하기 전까지 대기
    replies: []
  };
  member.guestbook.push(post);
  // [AI] 저장 실패 시 방금 넣은 글을 빼고, 입력한 내용은 지우지 않음
  if (!saveLocal(data)) {
    member.guestbook.pop();
    return;
  }
  myPosts.push(post.id);
  localStorage.setItem(MY_POSTS_KEY, JSON.stringify(myPosts));
  // 서버(공유) 저장 후 주인 관리자 화면에 실시간 알림 (socket.emit)
  pushRemote(data)
    .then(function () {
      if (socket) socket.emit("guestbook:new", { member: member.id });
    })
    .catch(function (err) {
      console.warn("[MTM] 서버 저장 실패:", err.message);
    });
  document.getElementById("postMsg").textContent =
    "✅ 접수됐어요! 페이지 주인이 수락하면 모두에게 보여요.";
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

// [수업확장] socket.io on 수신(수업) + Promise(수업 외): 새 글 알림 반영
// [AI] socket.io: 주인이 수락·숨김·삭제를 저장하면 새로고침 없이 목록 갱신
//   서버 emit("guestbook:refresh") → 여기 on → 서버에서 다시 받아 그림
connectSocket("talk-" + member.id).then(function (s) {
  socket = s;
  if (!s) return; // 서버가 꺼져 있으면 예전처럼 새로고침으로 확인
  s.on("guestbook:refresh", function () {
    syncMember(member.id)
      .then(function (fresh) {
        member.guestbook = fresh.guestbook; // 같은 member 객체를 갱신
        member.greeting = fresh.greeting;
        renderGreeting();
        data[member.id] = member;
        renderComments();
      })
      .catch(function (err) {
        console.warn("[MTM] 새 목록을 받지 못했어요:", err.message);
      });
  });
});
