// ===== 발표용 대시보드: 통계 + BOM(navigator/screen) =====
const data = loadData();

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

    const total = m.guestbook.length;
    const hidden = m.guestbook.filter(function (c) {
      return c.isHidden;
    }).length;
    const replied = m.guestbook.filter(function (c) {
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
      "개</p>";
  }
  document.getElementById("expBars").innerHTML = bars;
  document.getElementById("talkStats").innerHTML = stats;
}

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

// ---------- [AI] 강의 핵심 기술 적용 현황판 ----------
// 객체 배열로 정리 → 반복문으로 표 생성 → jQuery 로 분류 필터
const TECHS = [
  {
    cat: "DOM",
    name: "getElementById · innerHTML · style",
    where: "모든 페이지",
    link: "../main/index.html?skip=1"
  },
  {
    cat: "DOM",
    name: "createElement · appendChild",
    where: "메인 카드, 타임라인, 방명록 댓글",
    link: "../talk/talk.html"
  },
  {
    cat: "DOM",
    name: "removeChild · parentElement",
    where: "관리자 목표·댓글 삭제",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "DOM",
    name: "this",
    where: "소개 탭·플립 카드",
    link: "../story/story.html#deep"
  },
  {
    cat: "DOM",
    name: "document.write()",
    where: "미래 명함 팝업 내용",
    link: "../future/future.html"
  },
  {
    cat: "이벤트",
    name: "mouseenter · mouseleave · click",
    where: "메인 카드 확대·흐림·퀵메뉴",
    link: "../main/index.html?skip=1"
  },
  {
    cat: "이벤트",
    name: "onkeydown · onkeyup · e.key",
    where: "메인 1·2·3 선택, 방명록 Enter·글자 수",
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
    where: "방명록 숨기기 버튼 vs 답글 접기",
    link: "../talk/talk.html"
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
    where: "미래 EXP, 기간 필터",
    link: "../future/future.html"
  },
  {
    cat: "이벤트",
    name: "oninput (range)",
    where: "미래 연도 슬라이더",
    link: "../future/future.html#vision"
  },
  {
    cat: "이벤트",
    name: "onload · new Image() · img.onload",
    where: "메인 초기화, 좋아하는 것 이미지",
    link: "../story/story.html#favorites"
  },
  {
    cat: "이벤트",
    name: "oncontextmenu",
    where: "좋아하는 것 카드 우클릭 방지",
    link: "../story/story.html#favorites"
  },
  {
    cat: "BOM",
    name: "setInterval · clearInterval",
    where: "로딩 게이지, 쿨타임, 이 대시보드",
    link: "../main/index.html"
  },
  {
    cat: "BOM",
    name: "setTimeout",
    where: "관리자 로그인 잠금, 안내 문구",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "BOM",
    name: "scrollTo · scrollBy",
    where: "TOP 버튼, 소개 하위 메뉴, 다음 시기",
    link: "../story/story.html"
  },
  {
    cat: "BOM",
    name: "window.open · window.close",
    where: "푸터 링크, 명함 팝업",
    link: "../future/future.html"
  },
  {
    cat: "BOM",
    name: "print · onbeforeprint · onafterprint",
    where: "10년 후 명함 인쇄",
    link: "../future/future.html#vision"
  },
  {
    cat: "BOM",
    name: "location · history",
    where: "?id 파싱, 홈 이동, 이전 페이지",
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
    name: "alert · confirm · prompt",
    where: "관리자 삭제 확인, 목표 수정",
    link: "../admin/hideonweb.html"
  },
  {
    cat: "jQuery",
    name: "$(document).ready · .on() · .show/.hide",
    where: "이 현황판 분류 필터",
    link: "#"
  }
];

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

// [jQuery] 분류 버튼으로 표 행 걸러 보기 (실습 11_30 의 .on() 방식)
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
      if (cat === "all" || $(this).data("cat") === cat) $(this).show();
      else $(this).hide();
    });
    showCount();
  });
  showCount();
});

// [AI] [BOM] history.back(): 이전 페이지로 (기록이 없으면 메인으로)
document.getElementById("backBtn").addEventListener("click", function () {
  if (history.length > 1) history.back();
  else location.href = "../main/index.html?skip=1";
});

renderStats();
renderSysInfo();
setInterval(renderSysInfo, 1000);
window.addEventListener("resize", renderSysInfo);
