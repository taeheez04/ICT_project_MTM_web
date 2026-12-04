// ===== 인트로 로딩 + 메인 캐릭터 선택 =====
// 이 파일은 두 개의 화면을 다룹니다.
//  1) 로딩 화면 (#loading): 게이지가 0~100%까지 차는 화면
//  2) 멤버 선택 화면 (#main): 캐릭터 카드 3장이 있는 화면

// 로딩이 끝나면 로딩 화면을 숨기고 멤버 선택 화면을 보여 줍니다.
let loadTimer = null;

// 13-2 이벤트 window.onload: 문서 로딩 완료 후 초기화
window.onload = function () {
  const data = loadData();
  renderCards(data);

  // 다른 페이지에서 왼쪽 위 로고(?skip=1)로 돌아온 경우 로딩 생략
  if (new URLSearchParams(location.search).get("skip") === "1") {
    showMain();
    return;
  }
  startLoading();
};

// ----- [로딩 화면] -----
// 13-3 BOM setInterval + 13-1 style.width: 0.1초마다 게이지 증가
function startLoading() {
  let percent = 0;
  const fill = document.getElementById("loadFill");
  const label = document.getElementById("loadPercent");
  loadTimer = setInterval(function () {
    percent += 5;
    fill.style.width = percent + "%";
    label.textContent = percent;
    if (percent >= 100) showMain();
  }, 100);
}

// ----- [전환] -----
// 13-3 clearInterval + classList(수업 외): 로딩 화면 숨기기
function showMain() {
  clearInterval(loadTimer); // [BOM] clearInterval()
  document.getElementById("loading").classList.add("hidden");
  document.getElementById("main").classList.remove("hidden");
}

// ----- [멤버 선택 화면] -----
// 13-1 DOM createElement/appendChild/innerHTML: 카드 3장 생성
function renderCards(data) {
  const row = document.getElementById("cardRow");
  for (const id of ["1", "2", "3"]) {
    const m = data[id];
    const card = document.createElement("div");
    card.className = "hero-card";
    card.style.setProperty("--card-color", m.color);
    // common.js 의 escapeHTML 사용
    card.innerHTML =
      '<div class="avatar">' +
      avatarInner(m) +
      "</div>" +
      "<h2>" +
      escapeHTML(m.name) +
      "</h2>" +
      '<p class="intro">' +
      escapeHTML(m.oneLineIntro) +
      "</p>" +
      '<div class="quick-menu">' +
      '<a class="pixel-btn" href="../introduce/introduce.html?id=' +
      id +
      '">Introduce</a>' +
      '<a class="pixel-btn" href="../future/future.html?id=' +
      id +
      '">Future</a>' +
      '<a class="pixel-btn" href="../talk/talk.html?id=' +
      id +
      '">Talk</a>' +
      "</div>";
    row.appendChild(card);
  }

  // 13-2 mouseenter/mouseleave + this: 올린 카드 확대, 나머지 흐림
  const cards = document.getElementsByClassName("hero-card");
  for (const card of cards) {
    card.addEventListener("mouseenter", function () {
      focusCard(this);
    });
    card.addEventListener("mouseleave", function () {
      clearFocus();
    });
  }
}

// 사진 있으면 img, 없으면 이름 첫 글자
function avatarInner(m) {
  const src = imageSrc(m.avatar);
  if (!src) return escapeHTML(m.name.charAt(0));
  return '<img src="' + escapeHTML(src) + '" alt="' + escapeHTML(m.name) + ' 프로필 사진">';
}

// 13-1 getElementsByClassName + style 변경: 선택 카드만 강조
function focusCard(target) {
  const cards = document.getElementsByClassName("hero-card");
  for (const other of cards) {
    const menu = other.querySelector(".quick-menu");
    if (other === target) {
      other.style.transform = "scale(1.08)";
      other.style.filter = "none";
      other.style.opacity = "1";
      menu.style.visibility = "visible";
    } else {
      other.style.transform = "scale(0.95)";
      other.style.filter = "blur(3px)";
      other.style.opacity = "0.5";
      menu.style.visibility = "hidden";
    }
  }
}

// 13-1 style 값 초기화: 모든 카드 원래 모양으로
function clearFocus() {
  const cards = document.getElementsByClassName("hero-card");
  for (const other of cards) {
    other.style.transform = "";
    other.style.filter = "";
    other.style.opacity = "";
    other.querySelector(".quick-menu").style.visibility = "hidden";
  }
}
