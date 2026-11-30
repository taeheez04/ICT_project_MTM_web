// ===== 소개 페이지: 타임라인 / Favorites / Deep =====
const page = initPage("story");
const member = page.member;

// ---------- 1. 스토리 타임라인 ----------
function renderTimeline() {
  const ol = document.getElementById("timeline");
  member.story.forEach(function (s) {
    const li = document.createElement("li");
    li.className = "tl-node";
    li.innerHTML =
      '<p class="stage">' +
      escapeHTML(s.stage) +
      " · " +
      escapeHTML(s.year) +
      "</p>" +
      '<div class="pixel-box detail"><h3>' +
      escapeHTML(s.title) +
      "</h3><p>" +
      escapeHTML(s.desc) +
      "</p></div>";
    ol.appendChild(li);
  });
}

// [BOM] window.scrollY + innerHeight 로 화면 중앙에 온 노드 활성화
function updateTimeline() {
  const nodes = document.getElementsByClassName("tl-node");
  const center = window.scrollY + window.innerHeight / 2;
  let activeIdx = 0;
  for (let i = 0; i < nodes.length; i++) {
    const top = nodes[i].getBoundingClientRect().top + window.scrollY;
    if (top < center) activeIdx = i;
  }
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].classList.toggle("active", i <= activeIdx);
  }
}

// ---------- 2. Favorites (탭 + 캐러셀) ----------
let currentCat = "food";
let currentIdx = 0;
const icons = { food: "🍔", music: "🎵", hobby: "🎮" };

// [이벤트] new Image() 로 이미지 프리로딩
function preloadImages() {
  for (const cat in member.favorites) {
    member.favorites[cat].forEach(function (item) {
      const src = imageSrc(item.img); // 안전한 주소만
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }
}

function renderFav() {
  const list = member.favorites[currentCat];
  const item = list[currentIdx];
  // 관리자에서 항목을 모두 지운 경우 안내 문구 (main 브랜치에서 합침)
  if (!item) {
    document.getElementById("favCard").innerHTML =
      '<p class="muted">아직 등록된 항목이 없어요.</p>';
    document.getElementById("dots").innerHTML = "";
    return;
  }
  // [AI] 이미지가 있어도 먼저 아이콘을 보여주고, 로딩이 끝나면 교체
  document.getElementById("favCard").innerHTML =
    '<div class="fav-img" id="favImg">' +
    icons[currentCat] +
    "</div>" +
    "<h3>" +
    escapeHTML(item.title) +
    "</h3>" +
    '<p class="muted">' +
    escapeHTML(item.desc) +
    "</p>";
  const src = imageSrc(item.img);
  if (src) loadFavImage(src);

  // 인디케이터 점
  const dots = document.getElementById("dots");
  dots.innerHTML = "";
  list.forEach(function (_, i) {
    const dot = document.createElement("span");
    dot.className = "dot" + (i === currentIdx ? " active" : "");
    dot.addEventListener("click", function () {
      currentIdx = i;
      renderFav();
    });
    dots.appendChild(dot);
  });
}

function setupFavorites() {
  const tabs = document.getElementsByClassName("fav-tab");
  for (const tab of tabs) {
    tab.addEventListener("click", function () {
      for (const t of tabs) t.classList.remove("active");
      this.classList.add("active"); // [DOM] this 로 클릭한 탭 활성화
      currentCat = this.dataset.cat;
      currentIdx = 0;
      renderFav();
    });
  }
  document.getElementById("prevBtn").addEventListener("click", function () {
    const len = member.favorites[currentCat].length;
    if (!len) return;
    currentIdx = (currentIdx - 1 + len) % len;
    renderFav();
  });
  document.getElementById("nextBtn").addEventListener("click", function () {
    const len = member.favorites[currentCat].length;
    if (!len) return;
    currentIdx = (currentIdx + 1) % len;
    renderFav();
  });
}

// [AI] [이벤트] img.onload / onerror: 이미지가 다 받아진 뒤에만 표시
// (경로가 틀리면 아이콘을 그대로 두어 깨진 그림이 보이지 않음)
function loadFavImage(src) {
  const img = new Image();
  img.alt = "";
  img.onload = function () {
    const box = document.getElementById("favImg");
    if (!box) return;
    box.innerHTML = "";
    box.appendChild(img);
  };
  img.onerror = function () {
    document.getElementById("favMsg").textContent =
      "이미지를 불러오지 못했어요: " + src;
  };
  img.src = src;
}

// [AI] [이벤트] oncontextmenu + return false: 취향 사진 우클릭 저장 방지
function blockRightClick() {
  document.getElementById("favCard").oncontextmenu = function () {
    const msg = document.getElementById("favMsg");
    msg.textContent = "🚫 사진 우클릭(저장)은 막혀 있어요";
    // [BOM] setTimeout 으로 2초 뒤 안내 문구 지우기
    setTimeout(function () {
      msg.textContent = "";
    }, 2000);
    return false;
  };
}

// [AI] 하위 메뉴: 버튼을 누르면 해당 섹션으로 [BOM] scrollTo
function setupSubNav() {
  const nav = document.getElementById("subNav");
  const gnbHeight = document.getElementById("gnb").offsetHeight;
  nav.style.top = gnbHeight + "px"; // GNB 바로 아래에 붙이기
  const buttons = nav.getElementsByTagName("button");
  for (const btn of buttons) {
    btn.addEventListener("click", function () {
      const target = document.getElementById(this.dataset.target);
      // GNB + 하위 메뉴 높이만큼 덜 내려가야 제목이 가려지지 않음
      const offset = gnbHeight + nav.offsetHeight + 8;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: top, behavior: "smooth" });
    });
  }
}

// [AI] "다음 시기" 버튼: 화면 중앙 아래의 첫 노드까지 [BOM] scrollBy
function setupNextStage() {
  document
    .getElementById("nextStageBtn")
    .addEventListener("click", function () {
      const nodes = document.getElementsByClassName("tl-node");
      const center = window.innerHeight / 2;
      for (const node of nodes) {
        const y = node.getBoundingClientRect().top;
        if (y > center + 5) {
          window.scrollBy({ top: y - center + 10, behavior: "smooth" });
          return;
        }
      }
      // 마지막 시기까지 봤으면 Favorites 로 이동
      document.querySelector('#subNav [data-target="favorites"]').click();
    });
}

// ---------- 3. Deep 플립 카드 ----------
function renderDeep() {
  const grid = document.getElementById("deepGrid");
  member.deep.forEach(function (d) {
    const card = document.createElement("div");
    card.className = "flip-card";
    card.innerHTML =
      '<div class="flip-inner">' +
      '<div class="flip-face pixel-box"><h3>' +
      escapeHTML(d.frontTitle) +
      "</h3><p>" +
      escapeHTML(d.frontText) +
      "</p></div>" +
      '<div class="flip-face flip-back pixel-box"><h3>' +
      escapeHTML(d.backTitle) +
      "</h3><p>" +
      escapeHTML(d.backText) +
      "</p></div>" +
      "</div>";
    // [이벤트] onclick + this: 클릭한 카드만 뒤집기
    card.onclick = function () {
      this.classList.toggle("flipped");
    };
    grid.appendChild(card);
  });
}

renderTimeline();
preloadImages();
setupFavorites();
renderFav();
renderDeep();
setupSubNav(); // [AI]
setupNextStage(); // [AI]
blockRightClick(); // [AI]
window.addEventListener("scroll", updateTimeline);
updateTimeline();
