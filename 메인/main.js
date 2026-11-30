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
    card.innerHTML =
      '<div class="avatar">' + avatarInner(m) + "</div>" +
      '<p class="p-label">' + escapeChar(m.nickname) + "</p>" +
      "<h2>" + escapeChar(m.name) + "</h2>" +
      '<p class="intro">' + escapeChar(m.oneLineIntro) + "</p>" +
      '<div class="quick-menu">' +
      '<a class="pixel-btn" href="../소개/story.html?id=' + id + '">Intro</a>' +
      '<a class="pixel-btn" href="../미래/future.html?id=' + id + '">Future</a>' +
      '<a class="pixel-btn" href="../소통란/talk.html?id=' + id + '">Guestbook</a>' +
      "</div>";
    row.appendChild(card);
  }

  // [이벤트] mouseenter / mouseleave: 호버 카드 확대, 나머지 흐림 + 퀵메뉴
  const cards = document.getElementsByClassName("hero-card");
  for (const card of cards) {
    card.addEventListener("mouseenter", function () {
      for (const other of cards) {
        if (other === this) {
          other.style.transform = "scale(1.08)";
          other.style.filter = "none";
          other.style.opacity = "1";
          other.querySelector(".quick-menu").style.visibility = "visible";
        } else {
          other.style.transform = "scale(0.95)";
          other.style.filter = "blur(3px)";
          other.style.opacity = "0.5";
        }
      }
    });
    card.addEventListener("mouseleave", function () {
      for (const other of cards) {
        other.style.transform = "";
        other.style.filter = "";
        other.style.opacity = "";
        other.querySelector(".quick-menu").style.visibility = "hidden";
      }
    });
  }
}

// 프로필 사진이 있으면 사진, 없으면 기존처럼 성(姓) 한 글자
function avatarInner(m) {
  const src = safeImageSrc(m.avatar);
  return src
    ? '<img src="' + src + '" alt="' + escapeChar(m.name) + ' 프로필 사진">'
    : escapeChar(m.name.charAt(0));
}

function escapeChar(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
