// ===== 발표용 대시보드 =====
const data = loadData();

// 13-3 BOM navigator·screen·location·history: 브라우저 정보 출력
function renderSysInfo() {
  const page = decodeURI(location.pathname).split("/").slice(-2).join("/");
  document.getElementById("sysInfo").textContent = [
    "> userAgent : " + navigator.userAgent,
    "> language  : " + navigator.language,
    "> online    : " + (navigator.onLine ? "ONLINE" : "OFFLINE"),
    "> screen    : " + screen.width + " x " + screen.height,
    "> colorDepth: " + screen.colorDepth + "bit",
    "> window    : " + window.innerWidth + " x " + window.innerHeight,
    "> location  : " + page + location.search,
    "> history   : " + history.length + " pages",
    "> time      : " + new Date().toLocaleTimeString()
  ].join("\n");
}

// 기본문법 배열·객체: 기술 현황표 데이터
const TECHS = [
  {
    cat: "DOM",
    name: "getElementById · innerHTML · style",
    where: "모든 페이지",
    link: "../main/main.html?skip=1"
  },
  {
    cat: "DOM",
    name: "createElement · appendChild",
    where: "메인 카드, 타임라인, 방명록 글",
    link: "../talk/talk.html"
  },
  {
    cat: "DOM",
    name: "removeChild · parentElement",
    where: "관리자 파일 삭제",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "DOM",
    name: "createElement('script') · onload · onerror",
    where: "socket.io 클라이언트를 서버에서 받아 붙이기",
    link: "../talk/talk.html"
  },
  {
    cat: "DOM",
    name: "this",
    where: "소개 탭·플립 카드",
    link: "../introduce/introduce.html#deep"
  },
  {
    cat: "이벤트",
    name: "mouseenter · mouseleave",
    where: "메인 카드 확대·흐림",
    link: "../main/main.html?skip=1"
  },
  {
    cat: "이벤트",
    name: "onkeydown · oninput · e.key",
    where: "방명록 Enter·글자 수",
    link: "../talk/talk.html"
  },
  {
    cat: "이벤트",
    name: "onsubmit · preventDefault",
    where: "방명록, 관리자 로그인",
    link: "../talk/talk.html"
  },
  {
    cat: "이벤트",
    name: "onchange · checkbox · radio",
    where: "관리자 목표 달성 체크, 미래 기간 필터",
    link: "../future/future.html"
  },
  {
    cat: "이벤트",
    name: "onload · new Image() · img.onload",
    where: "메인 초기화, 좋아하는 것 이미지",
    link: "../introduce/introduce.html#favorites"
  },
  {
    cat: "BOM",
    name: "setInterval · clearInterval",
    where: "로딩 게이지, 쿨타임, 이 대시보드",
    link: "../main/main.html"
  },
  {
    cat: "BOM",
    name: "setTimeout",
    where: "관리자 로그인 잠금, 소개 스크롤 잠금",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "BOM",
    name: "scrollTo",
    where: "소개 하위 메뉴",
    link: "../introduce/introduce.html"
  },
  {
    cat: "BOM",
    name: "window.open",
    where: "푸터 링크(GitHub·Instagram)",
    link: "../future/future.html"
  },
  {
    cat: "BOM",
    name: "location · history",
    where: "?id 파싱(search), 푸터 더블클릭 관리자 진입(href), 동기화·백업 복구 후 새로고침(reload), 이 대시보드 기록 수(history.length)",
    link: "#"
  },
  {
    cat: "BOM",
    name: "navigator · screen",
    where: "이 대시보드 시스템 정보",
    link: "#"
  },
  {
    cat: "BOM",
    name: "alert · confirm",
    where: "관리자 삭제·거절 확인, 방명록 도배 방지",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "통신",
    name: "socket.io 클라이언트 emit · on",
    where: "새 글 알림, 저장하면 소통란 갱신, 이 대시보드 자동 갱신",
    link: "../talk/talk.html"
  },
  {
    cat: "서버",
    name: "Express · express.static",
    where: "server/app.js: 웹 전체 + uploads 제공",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "app.get / post / put / delete (REST)",
    where: "/api/files 목록·업로드·삭제, /api/data 저장·방명록 추가, /api/backup(GET), /api/restore(POST)",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "req.params · req.query · req.body",
    where: "/api/files/:member/:name, ?member=, 업로드 본문, x-password 헤더(req.get)",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "res.status().json() · 404 · 미들웨어",
    where: "오류 응답, 오류 처리 미들웨어",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "body-parser (json)",
    where: "JSON 으로 사진 업로드 및 글 저장(PUT)·방명록 등록(POST)",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "morgan",
    where: "서버 요청 로그 출력",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "socket.io 서버 on · join · to(room).emit",
    where: "방(room)별 방명록·파일 변경 알림 중계",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "배열 find · filter",
    where: "소개 스크롤 칸 찾기, 파일 종류별 목록",
    link: "#serverBox"
  },
  {
    cat: "jQuery",
    name: "$(document).ready · .on() · .toggle()",
    where: "이 현황판 분류 필터",
    link: "#"
  },
  // 수업 외 기능 (AI 도움으로 구현)
  {
    cat: "AI 사용",
    name: "Audio · play/pause · currentTime · ontimeupdate",
    where: "소개 좋아하는 것 음악 듣기",
    link: "../introduce/introduce.html#favorites"
  },
  {
    cat: "AI 사용",
    name: "fetch · Promise (then · catch)",
    where: "서버 글 저장, 파일 서버 목록·삭제",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "AI 사용",
    name: "FileReader · FormData · JSON.stringify",
    where: "프로필·좋아하는 것 사진은 JSON(base64), 스토리 사진·음악은 폼으로 업로드",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "AI 사용",
    name: "multer (수업 외)",
    where: "스토리 사진·음악 폼 업로드",
    link: "#serverBox"
  },
  {
    cat: "AI 사용",
    name: "localStorage · sessionStorage",
    where: "글 임시 보관·동기화, 방명록 쿨타임, 음량 기억, 대시보드 잠금",
    link: "../talk/talk.html"
  },
  {
    cat: "AI 사용",
    name: "Canvas · 마우스 끌기",
    where: "관리자 사진 편집 창(정사각형 자르기)",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "AI 사용",
    name: "<template> 복제 · classList · CSS 변수",
    where: "타임라인 칸, 로딩 화면 숨기기, 답글 접기, 멤버 대표 색",
    link: "../introduce/introduce.html"
  },
  {
    cat: "AI 사용",
    name: "zip 백업 · 복구 (zlib · Blob)",
    where: "관리자 전체 내보내기·가져오기(server/backup.js)",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "AI 사용",
    name: "os 모듈",
    where: "서버 실행 때 다른 컴퓨터용 주소 출력",
    link: "#serverBox"
  }
];

// 13-1 createElement·appendChild: 현황표 그리기
function renderTechBoard() {
  const body = document.getElementById("techBody");
  for (const t of TECHS) {
    const tr = document.createElement("tr");
    tr.dataset.cat = t.cat;
    tr.innerHTML =
      '<td class="cat">' +
      escapeHTML(t.cat) +
      "</td>" +
      "<td>" +
      escapeHTML(t.name) +
      "</td>" +
      "<td>" +
      escapeHTML(t.where) +
      "</td>" +
      '<td><a href="' +
      escapeHTML(t.link) +
      '">보기 ▶</a></td>';
    body.appendChild(tr);
  }
}

// jQuery ready·on·toggle: 분류 버튼으로 표 걸러 보기
$(document).ready(function () {
  renderTechBoard();
  const showCount = function () {
    $("#techCount").text($("#techBody tr:visible").length + "개 기술");
  };
  $("#techFilter").on("click", "button", function () {
    const cat = $(this).data("cat");
    $("#techFilter button").removeClass("active");
    $(this).addClass("active");
    $("#techBody tr").each(function () {
      $(this).toggle(cat === "all" || $(this).data("cat") === cat);
    });
    showCount();
  });
  showCount();
});

// Promise·fetch(수업 외): 멤버별 파일 수·용량
function renderServerBox() {
  Promise.all(["1", "2", "3"].map(function (id) {
    return listFiles(id);
  })).then(function (lists) {
    let text = "> 파일 서버 : ON  " + serverUrl() + "\n";
    lists.forEach(function (files, i) {
      let bytes = 0;
      let audio = 0;
      files.forEach(function (f) {
        bytes += f.size;
        if (f.kind === "audio") audio++;
      });
      text += "> " + data[String(i + 1)].name + " : 사진 " + (files.length - audio) +
        " · 음악 " + audio + " · " + (bytes / 1048576).toFixed(1) + "MB\n";
    });
    document.getElementById("serverInfo").textContent = text;
  }).catch(function () {
    document.getElementById("serverInfo").textContent = "> 파일 서버 : OFF";
  });
}

// Promise·fetch(수업 외): 서버의 멤버별 방명록·목표 달성률 (EXP 막대는 미래 페이지와 같은 모양)
function renderMembers() {
  fetch(serverUrl() + "/api/data", { cache: "no-store" }).then(readJSON).then(function (all) {
    const box = document.getElementById("memberList");
    box.textContent = "";
    ["1", "2", "3"].forEach(function (id) {
      const m = all[id];
      const gb = m.guestbook || [];
      const pending = gb.filter(function (c) { return c.status === "pending"; }).length;
      const hidden = gb.filter(function (c) { return c.status !== "pending" && c.isHidden; }).length;
      const replies = gb.reduce(function (n, c) { return n + (c.replies ? c.replies.length : 0); }, 0);
      const done = m.goals.filter(function (g) { return g.checked; }).length;
      const percent = m.goals.length ? Math.round((done / m.goals.length) * 100) : 0;
      const row = document.createElement("p");
      row.textContent = "> " + m.name + " : 방명록 " + gb.length + " (대기 " + pending +
        " · 숨김 " + hidden + " · 답글 " + replies + ") · 목표 " + done + "/" + m.goals.length + " (" + percent + "%)";
      const bar = document.createElement("div");
      bar.className = "exp-bar";
      const fill = document.createElement("div");
      fill.className = "exp-fill";
      fill.style.width = percent + "%";
      bar.appendChild(fill);
      box.append(row, bar);
    });
  }).catch(function () {
    document.getElementById("memberList").textContent = "> 멤버 정보를 불러오지 못했어요";
  });
}

// socket.io 클라이언트 on(수업 외): 방명록·파일이 바뀌면 해당 칸을 다시 그림
connectSocket("admin-1").then(function (socket) {
  ["admin-2", "admin-3", "talk-1", "talk-2", "talk-3"].forEach(function (r) {
    socket.emit("join", { room: r });
  });
  socket.on("guestbook:pending", renderMembers);
  socket.on("guestbook:refresh", renderMembers);
  socket.on("files:changed", renderServerBox);
});

renderServerBox();
renderMembers();
renderSysInfo();
// 13-3 setInterval: 1초마다 갱신
setInterval(renderSysInfo, 1000);
