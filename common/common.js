// ===== 공통: URL 파라미터, 헤더/푸터, 네비게이션 =====

// [BOM] location.search 로 ?id= 파싱
function getMemberId() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  return ["1", "2", "3"].includes(id) ? id : "1";
}

// XSS 방지용 이스케이프
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 상단 GNB 렌더링 (current: 현재 메뉴 이름)
function renderHeader(member, current) {
  const id = member.id;
  const menus = [
    { key: "story", label: "Introduce", href: "../story/story.html?id=" + id },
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
    window.location.href = "../main/index.html?skip=1";
  });
}

// 하단 푸터 렌더링
function renderFooter(member) {
  const c = member.contact;
  const footer = document.getElementById("footer");
  footer.className = "footer";
  footer.innerHTML =
    '<div class="footer-inner">' +
    '<span class="footer-logo" id="footerLogo" title="">▲ MTM</span>' +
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

// 서브 페이지 공통 초기화
function initPage(current) {
  const data = loadData();
  const member = data[getMemberId()];
  document.documentElement.style.setProperty("--member", member.color);
  document.title = "MTM · " + member.name + " · " + current;
  renderHeader(member, current);
  renderFooter(member);
  setupTopButton();
  return { data: data, member: member };
}
