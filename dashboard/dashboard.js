// ===== 발표용 대시보드: 통계 + BOM(navigator/screen) =====
const data = loadData();

// [수업적용] 13-1 innerHTML: 멤버별 달성률·방명록 통계 표시
function renderStats() {
  let bars = "",
    stats = "";
  for (const id of ["1", "2", "3"]) {
    const m = data[id];
    const done = m.goals.filter(function (g) {
      return g.checked;
    }).length;
    const pct = m.goals.length ? Math.round((done / m.goals.length) * 100) : 0;
    bars +=
      '<div class="bar-row"><p>' +
      escapeHTML(m.name) +
      " · " +
      pct +
      "%</p>" +
      '<div class="exp-bar"><div class="exp-fill" style="width:' +
      pct +
      "%;background:" +
      m.color +
      '"></div></div></div>';

    // [AI] 수락된 글만 통계에 넣고, 대기 중은 따로 셈
    const approved = m.guestbook.filter(function (c) {
      return c.status !== "pending";
    });
    const waiting = m.guestbook.length - approved.length;
    const total = approved.length;
    const hidden = approved.filter(function (c) {
      return c.isHidden;
    }).length;
    const replied = approved.filter(function (c) {
      return c.replies.length > 0;
    }).length;
    stats +=
      "<p>" +
      escapeHTML(m.name) +
      ": 방명록 " +
      total +
      "개 · 답글률 " +
      (total ? Math.round((replied / total) * 100) : 0) +
      "% · 숨김 " +
      hidden +
      "개 · 수락 대기 " +
      waiting +
      "개</p>";
  }
  document.getElementById("expBars").innerHTML = bars;
  document.getElementById("talkStats").innerHTML = stats;
}

// [수업적용] 13-3 BOM navigator/screen/location/history: 브라우저 정보
// [BOM] navigator / screen 정보 실시간 출력
function renderSysInfo() {
  document.getElementById("sysInfo").textContent =
    "> userAgent : " +
    navigator.userAgent +
    "\n" +
    "> language  : " +
    navigator.language +
    "\n" +
    "> online    : " +
    (navigator.onLine ? "ONLINE" : "OFFLINE") +
    "\n" +
    "> screen    : " +
    screen.width +
    " x " +
    screen.height +
    "\n" +
    "> colorDepth: " +
    screen.colorDepth +
    "bit\n" +
    "> window    : " +
    window.innerWidth +
    " x " +
    window.innerHeight +
    "\n" +
    // [AI] [BOM] location 정보
    "> location  : " +
    decodeURI(location.pathname).split("/").slice(-2).join("/") +
    location.search +
    "\n" +
    "> history   : " +
    history.length +
    " pages\n" +
    "> time      : " +
    new Date().toLocaleTimeString();
}

// [수업적용] 기본문법 배열·객체: 기술 현황표 데이터
// ---------- [AI] 강의 핵심 기술 적용 현황판 ----------
// 객체 배열로 정리 → 반복문으로 표 생성 → jQuery 로 분류 필터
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
    name: "mouseenter · mouseleave · click",
    where: "메인 카드 확대·흐림·퀵메뉴",
    link: "../main/main.html?skip=1"
  },
  {
    cat: "이벤트",
    name: "onkeydown · onkeyup · e.key",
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
    name: "stopPropagation (버블링)",
    where: "메인 카드 클릭 vs 바깥 클릭(선택 해제)",
    link: "../main/main.html?skip=1"
  },
  {
    cat: "이벤트",
    name: "onfocus · onblur",
    where: "방명록 닉네임",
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
    cat: "이벤트",
    name: "oncontextmenu",
    where: "좋아하는 것 카드 우클릭 방지",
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
    where: "관리자 로그인 잠금, 안내 문구",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "BOM",
    name: "scrollTo",
    where: "TOP 버튼, 소개 하위 메뉴",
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
    where: "?id 파싱, 홈 이동, 방문 기록 수",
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
    where: "관리자 삭제·거절 확인, 방명록 빈 글",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "이벤트",
    name: "Audio · play/pause · ontimeupdate · onended",
    where: "소개 좋아하는 것 음악 듣기",
    link: "../introduce/introduce.html#favorites"
  },
  {
    cat: "통신",
    name: "fetch · Promise (then · catch)",
    where: "서버 글 저장, 파일 서버 목록·삭제",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "통신",
    name: "FileReader · FormData · JSON.stringify",
    where: "사진은 JSON(base64), 음악은 폼으로 업로드",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "통신",
    name: "socket.io 클라이언트 emit · on",
    where: "새 글 알림, 수락 즉시 소통란 갱신",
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
    name: "app.get / post / delete (REST)",
    where: "/api/files 목록·업로드·삭제",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "req.params · req.query · req.body",
    where: "/api/files/:member/:name, ?member=, 업로드 본문",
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
    name: "body-parser (json · urlencoded)",
    where: "사진 업로드(JSON) 해석",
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
    name: "multer (수업 외)",
    where: "음악 파일 폼 업로드",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "socket.io 서버 on · join · to(room).emit",
    where: "방(room)별 방명록 알림 중계",
    link: "#serverBox"
  },
  {
    cat: "서버",
    name: "배열 find · filter",
    where: "파일 1개 찾기, 종류별 목록",
    link: "#serverBox"
  },
  {
    cat: "jQuery",
    name: "$(document).ready · .on() · .show/.hide",
    where: "이 현황판 분류 필터",
    link: "#"
  }
];

// [수업적용] 13-1 createElement(tr)/appendChild: 기술 현황표 그리기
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

// [수업적용] jQuery $(document).ready + $(선택자): jQuery 적용 부분
// [jQuery] 분류 버튼으로 표 행 걸러 보기 (실습 11_30 의 .on() 방식)
$(document).ready(function () {
  renderTechBoard();
  // [수업확장] jQuery $()·text(수업) + on/show/hide(자료 밖): 분류 필터
  const showCount = function () {
    $("#techCount").text($("#techBody tr:visible").length + "개 기술");
  };
  $("#techFilter").on("click", "button", function () {
    const cat = $(this).data("cat");
    $("#techFilter button").removeClass("active");
    $(this).addClass("active");
    $("#techBody tr").each(function () {
      if (cat === "all" || $(this).data("cat") === cat) $(this).show();
      else $(this).hide();
    });
    showCount();
  });
  showCount();
});

// [수업외] Promise·fetch(수업 외): 파일 서버 상태 표시
// [AI] 파일 서버 상태 + 멤버별 올린 파일 수 (fetch → /api/files)
function renderServerBox() {
  const box = document.getElementById("serverInfo");
  checkServer().then(function (on) {
    if (!on) {
      box.textContent =
        (onServerPage()
          ? "> 파일 서버 : OFF (프로젝트 폴더에서 npm start)\n"
          : "> 파일 서버 : 확인 안 함 (파일로 열림)\n") +
        "> 주소      : " +
        serverUrl() +
        "/dashboard/dashboard.html";
      return;
    }
    Promise.all(
      ["1", "2", "3"].map(function (id) {
        return listFiles(id).catch(function () {
          return [];
        });
      })
    ).then(function (lists) {
      let text = "> 파일 서버 : ON  " + serverUrl() + "\n";
      lists.forEach(function (files, i) {
        const audio = files.filter(function (f) {
          return f.kind === "audio";
        }).length;
        text +=
          "> " +
          data[String(i + 1)].name +
          " : 사진 " +
          (files.length - audio) +
          " · 음악 " +
          audio +
          "\n";
      });
      box.textContent = text;
    });
  });
}

renderStats();
renderServerBox();
renderSysInfo();
// [수업적용] 13-3 setInterval + 13-2 resize: 1초마다·창 크기 변경 시 갱신
setInterval(renderSysInfo, 1000);
window.addEventListener("resize", renderSysInfo);
