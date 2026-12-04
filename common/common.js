// ===== 공통: URL 파라미터, 헤더/푸터, 네비게이션 =====

// [수업확장] 13-3 location.search + URLSearchParams(수업 외): ?id= 읽기
// [BOM] location.search 로 ?id= 파싱
function getMemberId() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  return ["1", "2", "3"].includes(id) ? id : "1";
}

// [수업외] 정규식 replace(수업 외): 특수문자 치환으로 XSS 방지
// XSS 방지용 이스케이프
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// [수업적용] jQuery자료 new Date(): 작성 시각 문자열 만들기
// 지금 시각 "YYYY-MM-DD HH:MM" (방명록 글·답글 작성 시각)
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

// [수업적용] 13-1 innerHTML + 13-2 click + 13-3 location.href: 상단 메뉴
// 상단 GNB 렌더링 (current: 현재 메뉴 이름)
function renderHeader(member, current) {
  const id = member.id;
  const menus = [
    { key: "introduce", label: "Introduce", href: "../introduce/introduce.html?id=" + id },
    { key: "future", label: "Future", href: "../future/future.html?id=" + id },
    { key: "talk", label: "Talk", href: "../talk/talk.html?id=" + id }
  ];
  let links = "";
  for (const m of menus) {
    links +=
      '<a href="' +
      m.href +
      '"' +
      (m.key === current ? ' class="active"' : "") +
      ">" +
      m.label +
      "</a>";
  }
  const header = document.getElementById("gnb");
  header.className = "gnb";
  header.innerHTML =
    '<div class="gnb-inner">' +
    '<span class="logo" id="gnbLogo" title="멤버 선택으로 돌아가기">▲ MTM · ' +
    escapeHTML(member.name) +
    "</span>" +
    links +
    "</div>";

  // [BOM] location.href: 왼쪽 위 로고 클릭 시 멤버 선택 화면으로 이동 (홈 버튼)
  document.getElementById("gnbLogo").addEventListener("click", function () {
    window.location.href = "../main/main.html?skip=1";
  });
}

// [수업적용] 13-2 click/dblclick + 13-3 window.open: 하단 영역
// 하단 푸터 렌더링
function renderFooter(member) {
  const c = member.contact;
  const footer = document.getElementById("footer");
  footer.className = "footer";
  footer.innerHTML =
    '<div class="footer-inner">' +
    '<span class="footer-logo" id="footerLogo">▲ MTM</span>' +
    "<span>☎ " +
    escapeHTML(c.phone) +
    "</span>" +
    "<span>✉ " +
    escapeHTML(c.email) +
    "</span>" +
    '<button class="link" data-url="' +
    escapeHTML(c.github) +
    '">GitHub</button>' +
    '<button class="link" data-url="' +
    escapeHTML(c.instagram) +
    '">Instagram</button>' +
    "</div>";

  // [BOM] window.open() 으로 외부 링크 새 창 열기
  const linkBtns = footer.getElementsByClassName("link");
  for (const btn of linkBtns) {
    btn.addEventListener("click", function () {
      window.open(this.dataset.url, "_blank");
    });
  }

  // 숨은 관리자 진입: 푸터 MTM 로고 더블클릭
  document
    .getElementById("footerLogo")
    .addEventListener("dblclick", function () {
      window.location.href = "../admin/hideonweb.html?id=" + member.id;
    });
}

// [수업적용] 13-1 createElement + 13-2 scroll + 13-3 scrollTo: TOP 버튼
// [BOM] scrollTo() 맨 위로 버튼
function setupTopButton() {
  const btn = document.createElement("button");
  btn.className = "pixel-btn top-btn";
  btn.textContent = "▲ TOP";
  document.body.appendChild(btn);
  btn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", function () {
    btn.style.display = window.scrollY > 300 ? "block" : "none";
  });
}

// [수업확장] 13-1·13-2 초기화 + CSS 변수·localStorage(수업 외)
// 서브 페이지 공통 초기화
function initPage(current) {
  const data = loadData();
  const member = data[getMemberId()];
  document.documentElement.style.setProperty("--member", member.color);
  const label = current.charAt(0).toUpperCase() + current.slice(1);
  document.title = "MTM · " + member.name + " · " + label;
  renderHeader(member, current);
  renderFooter(member);
  setupTopButton();
  return { data: data, member: member };
}

// [수업외] 정규식(수업 외): 허용된 사진·음악 주소인지 검사
// data:image 중 jpeg·png·webp·gif 형식(base64)만 이미지로 인정
function safeImageSrc(src) {
  return typeof src === "string" &&
    /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src)
    ? src
    : "";
}

// [AI] 파일 서버에 올린 파일 주소 → 지금 화면에서 열 수 있는 주소
// 데이터에는 "/uploads/1/a.jpg" 처럼 경로만 저장 (다른 컴퓨터에서 열어도
// 그 컴퓨터가 접속한 서버 주소가 붙도록). 예전에 저장된
// "http://localhost:5000/uploads/..." 도 경로로 바꿔서 처리
function serverFileSrc(src) {
  if (typeof src !== "string") return "";
  const old = /^https?:\/\/(localhost|127\.0\.0\.1):5000(\/uploads\/.+)$/.exec(
    src
  );
  const path = old ? old[2] : src;
  if (!/^\/uploads\/[\w\-./]+$/.test(path) || path.indexOf("..") !== -1) {
    return "";
  }
  // 서버로 연 화면(http://IP:5000/...)이면 경로 그대로 = 같은 서버
  const onServer =
    /^https?:$/.test(location.protocol) && location.port === "5000";
  const base = typeof MTM_SERVER === "string" ? MTM_SERVER : "";
  return onServer ? path : base.replace(/\/+$/, "") + path;
}

// [AI] 음악 주소: 서버 파일, http(s) 또는 폴더 안 경로(.mp3 등)만 허용
function audioSrc(src) {
  if (typeof src !== "string") return "";
  if (serverFileSrc(src)) return serverFileSrc(src);
  if (/^https?:\/\//.test(src)) return src;
  if (/^(\.\.?\/)*[\w\-./]+\.(mp3|m4a|wav|ogg)$/i.test(src)) return src;
  return "";
}

// [AI] 화면에 쓸 이미지 주소 고르기
// - 업로드한 사진(data:image), http(s) 주소, 폴더 안 상대 경로(../폴더/a.jpg)
//   만 허용하고 javascript: 같은 위험한 주소는 빈 값으로
function imageSrc(src) {
  if (safeImageSrc(src)) return src;
  if (typeof src !== "string") return "";
  if (serverFileSrc(src)) return serverFileSrc(src); // [AI] 파일 서버
  if (/^https?:\/\//.test(src)) return src;
  if (/^(\.\.?\/)*[\w\-./]+\.(png|jpe?g|gif|webp|svg)$/i.test(src)) return src;
  return "";
}
