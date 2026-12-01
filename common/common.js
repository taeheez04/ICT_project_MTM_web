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

// ===== 프로필 사진: 업로드한 이미지를 정사각형으로 잘라 작게 줄임 =====
// 반환: Promise<dataURL(JPEG)>
function resizeImageFile(file, size) {
  size = size || 240;
  return new Promise(function (resolve, reject) {
    if (!file || !/^image\//.test(file.type))
      return reject(new Error("이미지 파일만 올릴 수 있어요."));
    if (file.size > 10 * 1024 * 1024)
      return reject(new Error("10MB 이하의 사진을 골라주세요."));
    const reader = new FileReader();
    reader.onerror = function () {
      reject(new Error("파일을 읽지 못했어요."));
    };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () {
        reject(new Error("이미지를 열지 못했어요."));
      };
      img.onload = function () {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        canvas
          .getContext("2d")
          .drawImage(
            img,
            (img.width - side) / 2,
            (img.height - side) / 2,
            side,
            side,
            0,
            0,
            size,
            size
          );
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// data:image 로 시작하는 값만 이미지로 인정
function safeImageSrc(src) {
  return typeof src === "string" &&
    /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src)
    ? src
    : "";
}

// [AI] 화면에 쓸 이미지 주소 고르기
// - 업로드한 사진(data:image), http(s) 주소, 폴더 안 상대 경로(../common/img/a.jpg)
//   만 허용하고 javascript: 같은 위험한 주소는 빈 값으로
// [AI] 파일 서버에 올린 파일 주소 → 지금 화면에서 열 수 있는 주소
// base 에는 "/uploads/1/a.jpg" 처럼 경로만 저장 (다른 컴퓨터에서 열어도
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

function imageSrc(src) {
  if (safeImageSrc(src)) return src;
  if (typeof src !== "string") return "";
  if (serverFileSrc(src)) return serverFileSrc(src); // [AI] 파일 서버
  if (/^https?:\/\//.test(src)) return src;
  if (/^(\.\.?\/)*[\w\-./]+\.(png|jpe?g|gif|webp|svg)$/i.test(src)) return src;
  return "";
}
