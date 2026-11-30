// ===== 인트로 로딩 + 메인 캐릭터 선택 =====
let loadTimer = null;

// [이벤트] onload: 문서 로딩 완료 후 초기화
window.onload = function () {
  const data = loadData();
  renderCards(data);

  // ?skip=1 로 돌아온 경우 로딩 생략
  if (new URLSearchParams(location.search).get("skip") === "1") {
    showMain();
    return;
  }
  startLoading();
  document.getElementById("skipBtn").addEventListener("click", showMain);
};

// [BOM] setInterval() 로 로딩 게이지 채우기
function startLoading() {
  let percent = 0;
  const fill = document.getElementById("loadFill");
  const label = document.getElementById("loadPercent");
  loadTimer = setInterval(function () {
    percent += 5;
    fill.style.width = percent + "%";
    label.innerHTML = percent;
    if (percent >= 100) showMain();
  }, 100);
}

function showMain() {
  clearInterval(loadTimer); // [BOM] clearInterval()
  document.getElementById("loading").classList.add("hidden");
  document.getElementById("main").classList.remove("hidden");
}

// [DOM] createElement / appendChild 로 카드 3장 생성
function renderCards(data) {
  const row = document.getElementById("cardRow");
  for (const id of ["1", "2", "3"]) {
    const m = data[id];
    const card = document.createElement("div");
    card.className = "hero-card";
    card.style.setProperty("--card-color", m.color);
    // [AI] escapeChar 대신 common.js 의 escapeHTML 로 통일
    card.innerHTML =
      '<div class="avatar">' +
      avatarInner(m) +
      "</div>" +
      '<p class="p-label">' +
      escapeHTML(m.nickname) +
      "</p>" +
      "<h2>" +
      escapeHTML(m.name) +
      "</h2>" +
      '<p class="intro">' +
      escapeHTML(m.oneLineIntro) +
      "</p>" +
      '<div class="quick-menu">' +
      '<a class="pixel-btn" href="../story/story.html?id=' +
      id +
      '">Intro</a>' +
      '<a class="pixel-btn" href="../future/future.html?id=' +
      id +
      '">Future</a>' +
      '<a class="pixel-btn" href="../talk/talk.html?id=' +
      id +
      '">Guestbook</a>' +
      "</div>";
    row.appendChild(card);
  }

  // [이벤트] mouseenter / mouseleave: 호버 카드 확대, 나머지 흐림 + 퀵메뉴
  const cards = document.getElementsByClassName("hero-card");
  for (const card of cards) {
    card.addEventListener("mouseenter", function () {
      focusCard(this);
    });
    card.addEventListener("mouseleave", function () {
      clearFocus();
    });
    // [AI] 터치 화면에서도 쓸 수 있게 클릭으로도 퀵메뉴 열기
    card.addEventListener("click", function (e) {
      // 퀵메뉴 링크를 누른 경우는 그대로 이동
      if (e.target.tagName === "A") return;
      focusCard(this);
      e.stopPropagation(); // 아래 document 클릭(해제)까지 전달 막기
    });
  }

  // [AI] 카드 바깥을 누르면 선택 해제
  document.addEventListener("click", clearFocus);

  // [AI] [이벤트] onkeydown + e.key: 1·2·3 으로 카드 선택, Esc 해제
  document.onkeydown = function (e) {
    if (document.getElementById("main").classList.contains("hidden")) {
      return; // 로딩 중에는 무시
    }
    if (e.key === "1" || e.key === "2" || e.key === "3") {
      focusCard(cards[Number(e.key) - 1]);
    } else if (e.key === "Escape") {
      clearFocus();
    }
  };
}

// [AI] 호버·클릭·키보드가 같이 쓰도록 기존 호버 코드를 함수로 분리
// 프로필 사진이 있으면 사진, 없으면 이름 첫 글자 (main 브랜치에서 합침)
function avatarInner(m) {
  const src = imageSrc(m.avatar);
  return src
    ? '<img src="' +
        escapeHTML(src) +
        '" alt="' +
        escapeHTML(m.name) +
        ' 프로필 사진">'
    : escapeHTML(m.name.charAt(0));
}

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

function clearFocus() {
  const cards = document.getElementsByClassName("hero-card");
  for (const other of cards) {
    other.style.transform = "";
    other.style.filter = "";
    other.style.opacity = "";
    other.querySelector(".quick-menu").style.visibility = "hidden";
  }
}
