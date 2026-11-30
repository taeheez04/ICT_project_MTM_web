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
      '<p class="stage">' + escapeHTML(s.stage) + " · " + escapeHTML(s.year) + "</p>" +
      '<div class="pixel-box detail"><h3>' + escapeHTML(s.title) + "</h3><p>" + escapeHTML(s.desc) + "</p></div>";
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
      if (item.img) {
        const img = new Image();
        img.src = item.img;
      }
    });
  }
}

function renderFav() {
  const list = member.favorites[currentCat];
  const item = list[currentIdx];
  if (!item) {
    document.getElementById("favCard").innerHTML = '<p class="muted">아직 등록된 항목이 없어요.</p>';
    document.getElementById("dots").innerHTML = "";
    return;
  }
  const imgSrc = safeImageSrc(item.img) || (/^https?:\/\//.test(item.img || "") ? item.img : "");
  const imgHTML = imgSrc
    ? '<img src="' + escapeHTML(imgSrc) + '" alt="">'
    : icons[currentCat];
  document.getElementById("favCard").innerHTML =
    '<div class="fav-img">' + imgHTML + "</div>" +
    "<h3>" + escapeHTML(item.title) + "</h3>" +
    '<p class="muted">' + escapeHTML(item.desc) + "</p>";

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

// ---------- 3. Deep 플립 카드 ----------
function renderDeep() {
  const grid = document.getElementById("deepGrid");
  member.deep.forEach(function (d) {
    const card = document.createElement("div");
    card.className = "flip-card";
    card.innerHTML =
      '<div class="flip-inner">' +
      '<div class="flip-face pixel-box"><h3>' + escapeHTML(d.frontTitle) + "</h3><p>" + escapeHTML(d.frontText) + "</p></div>" +
      '<div class="flip-face flip-back pixel-box"><h3>' + escapeHTML(d.backTitle) + "</h3><p>" + escapeHTML(d.backText) + "</p></div>" +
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
window.addEventListener("scroll", updateTimeline);
updateTimeline();
