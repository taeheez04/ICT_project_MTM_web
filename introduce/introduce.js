// ===== 소개 페이지: 타임라인 / Favorites / Personal 특징 =====
const page = initPage("introduce");
const member = page.member;

// ---------- 1. 스토리 타임라인 ----------
function renderTimeline() {
  const ol = document.getElementById("timeline");
  // [AI] HTML 의 <template> 을 복사(cloneNode)해서 한 칸씩 채움
  const tpl = document.getElementById("tlTemplate");
  member.story.forEach(function (s) {
    const li = tpl.content.firstElementChild.cloneNode(true);
    li.querySelector(".stage").textContent = s.stage + " · " + s.year;
    li.querySelector(".tl-title").textContent = s.title;
    li.querySelector(".tl-desc").textContent = s.desc;
    // [AI] 사진란: 사진이 없으면 지워서 빈칸이 생기지 않게
    const img = li.querySelector(".tl-photo");
    const src = imageSrc(s.img);
    if (src) {
      img.src = src;
      img.alt = s.stage + " 사진";
      // 서버가 꺼져 사진을 못 받으면 그때도 지움 → 글만 보임
      img.onerror = function () {
        img.remove();
      };
    } else {
      img.remove();
    }
    ol.appendChild(li);
  });
}

// [AI] 타임라인 한 칸을 화면 위쪽(GNB·하위 메뉴 바로 아래)에 맞추는 위치
function stepOffset() {
  const gnb = document.getElementById("gnb").offsetHeight;
  const nav = document.getElementById("subNav").offsetHeight;
  return gnb + nav + 24;
}

// [BOM] window.scrollY 로 위쪽에 맞춰진 노드까지 활성화
// [AI] 예전에는 화면 중앙 기준이라 한 번에 여러 칸이 한꺼번에 열렸음
function updateTimeline() {
  const nodes = document.getElementsByClassName("tl-node");
  const line = window.scrollY + stepOffset() + 40;
  let activeIdx = 0;
  for (let i = 0; i < nodes.length; i++) {
    const top = nodes[i].getBoundingClientRect().top + window.scrollY;
    if (top < line) activeIdx = i;
  }
  // 화면이 커서 맨 아래까지 내려도 마지막 칸이 위쪽 기준선에 못 닿는 경우
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  if (nodes.length && window.scrollY >= maxY - 2) activeIdx = nodes.length - 1;
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].classList.toggle("active", i <= activeIdx);
  }
}

// [AI] 한 칸씩 멈추며 스크롤: 휠·터치·방향키로 빠르게 내려도
// 다음 칸(예: 초등학교 → 중학교)에서 멈추고, 그 칸의 이벤트가 열리는 걸 볼 수 있음
// 타임라인 끝(마지막 칸)을 지나면 평소처럼 자유롭게 스크롤됨
let stepLocked = false; // 한 칸 이동 중에는 다른 입력을 받지 않음
let lockTimer = null; // 잠금을 푸는 타이머 (하나만 유지)

function lockFor(ms) {
  stepLocked = true;
  clearTimeout(lockTimer);
  lockTimer = setTimeout(function () {
    stepLocked = false;
  }, ms);
}
let lastWheelTime = 0;
let lastWheelDelta = 0;

// 각 칸이 맞춰질 스크롤 위치들
function stepAnchors() {
  const nodes = document.getElementsByClassName("tl-node");
  const out = [];
  for (const n of nodes) {
    out.push(n.getBoundingClientRect().top + window.scrollY - stepOffset());
  }
  return out;
}

// dir: 1(아래로) / -1(위로). 이동할 위치를 돌려주고, 평소 스크롤이면 null
function stepTarget(dir) {
  // 페이지 맨 아래보다 더 내려갈 수 없으므로 그 안으로 맞춤
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const a = stepAnchors().map(function (v) {
    return Math.max(0, Math.min(v, maxY));
  });
  if (!a.length) return null;
  const y = window.scrollY;
  const EPS = 8;
  if (dir > 0) {
    const next = a.find(function (v) {
      return v > y + EPS;
    });
    return next === undefined ? null : next;
  }
  // 위로: 타임라인에서 멀리 내려가 있으면(Favorites·Personal 특징) 평소대로
  if (y > a[a.length - 1] + window.innerHeight * 0.6) return null;
  const prev = a.filter(function (v) {
    return v < y - EPS;
  });
  return prev.length ? prev[prev.length - 1] : null;
}

// 한 칸 이동 (smooth) 후 잠깐 잠금
function goStep(target) {
  lockFor(700);
  window.scrollTo({ top: target, behavior: "smooth" });
}

function setupStepScroll() {
  // [이벤트] wheel: 휠·트랙패드 (preventDefault 를 쓰려면 passive:false)
  window.addEventListener(
    "wheel",
    function (e) {
      if (e.ctrlKey || !e.deltaY) return; // 확대(Ctrl+휠)·가로 스크롤은 그대로
      const now = Date.now();
      const gap = now - lastWheelTime;
      const size = Math.abs(e.deltaY);
      const decaying = gap < 150 && size <= lastWheelDelta; // 관성으로 약해지는 중
      lastWheelTime = now;
      lastWheelDelta = size;
      const target = stepTarget(e.deltaY > 0 ? 1 : -1);
      if (stepLocked) {
        if (target !== null) e.preventDefault();
        return;
      }
      if (target === null) return;
      e.preventDefault();
      if (!decaying) goStep(target);
    },
    { passive: false },
  );

  // [이벤트] keydown: 방향키·PageUp/Down·스페이스도 한 칸씩
  window.addEventListener("keydown", function (e) {
    const down = ["ArrowDown", "PageDown", " "];
    const up = ["ArrowUp", "PageUp"];
    const isDown = down.includes(e.key) && !e.shiftKey;
    const isUp = up.includes(e.key) || (e.key === " " && e.shiftKey);
    if (!isDown && !isUp) return;
    const t = e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "BUTTON") return;
    const target = stepTarget(isDown ? 1 : -1);
    if (target === null) return;
    e.preventDefault();
    if (!stepLocked) goStep(target);
  });

  // [이벤트] touchstart / touchmove / touchend: 휴대폰은 손가락을 밀면 한 칸
  let touchY = null;
  let touchTarget = null;
  window.addEventListener(
    "touchstart",
    function (e) {
      touchY = e.touches[0].clientY;
      touchTarget = null;
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    function (e) {
      if (touchY === null) return;
      const dy = touchY - e.touches[0].clientY; // 양수: 아래로 스크롤
      touchTarget = stepTarget(dy > 0 ? 1 : -1);
      if (touchTarget !== null) e.preventDefault(); // 기본 스크롤 막기
    },
    { passive: false },
  );
  window.addEventListener("touchend", function (e) {
    if (touchY === null) return;
    const dy = touchY - e.changedTouches[0].clientY;
    touchY = null;
    if (Math.abs(dy) < 40 || stepLocked) return; // 살짝 닿은 건 무시
    const target = stepTarget(dy > 0 ? 1 : -1);
    if (target !== null) goStep(target);
  });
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

// [AI] 음악 재생기: 카드마다 새로 만들지 않고 하나를 다시 씀
const player = new Audio();
player.preload = "none";

// [AI] 음량(0~1): 이 브라우저에 기억해 두고 다음에도 같은 크기로
const VOLUME_KEY = "mtmVolume";
const savedVolume = parseFloat(localStorage.getItem(VOLUME_KEY));
player.volume = savedVolume >= 0 && savedVolume <= 1 ? savedVolume : 0.7;

// [AI] 음량 조절: 슬라이더(oninput) + 스피커 버튼(음소거 켜고 끄기)
function setupVolume() {
  const range = document.getElementById("volumeRange");
  const mute = document.getElementById("muteBtn");
  function show() {
    const v = player.muted ? 0 : player.volume;
    range.value = Math.round(v * 100);
    mute.textContent = v === 0 ? "🔇" : v < 0.5 ? "🔉" : "🔊";
    mute.setAttribute("aria-label", v === 0 ? "음소거 해제" : "음소거");
  }
  range.oninput = function () {
    player.muted = false;
    player.volume = this.value / 100;
    localStorage.setItem(VOLUME_KEY, String(player.volume));
    show();
  };
  mute.onclick = function () {
    // 음량이 0 인 상태에서 누르면 들리는 크기로 되돌림
    if (player.volume === 0) {
      player.muted = false;
      player.volume = 0.7;
    } else {
      player.muted = !player.muted;
    }
    show();
  };
  show();
}

// [AI] 카드에 음악이 있으면 재생 버튼 + 진행 막대 + 음량 조절 붙이기
// play()/pause(), ontimeupdate(진행), onended(끝), onerror(서버 꺼짐)
function setupFavAudio(src) {
  const box = document.createElement("div");
  box.className = "fav-audio";
  box.innerHTML =
    '<button class="pixel-btn" type="button" id="playBtn" aria-label="재생">' +
    "▶</button>" +
    '<div class="bar"><i id="playFill"></i></div>' +
    '<button class="pixel-btn" type="button" id="muteBtn"></button>' +
    '<input type="range" id="volumeRange" class="volume" min="0" max="100"' +
    ' step="5" aria-label="음량">';
  document.getElementById("favCard").appendChild(box);
  const btn = document.getElementById("playBtn");
  const fill = document.getElementById("playFill");
  player.src = src;
  setupVolume();
  btn.onclick = function () {
    if (player.paused) {
      player.play().catch(function () {
        btn.textContent = "⚠ 재생 실패";
      });
    } else {
      player.pause();
    }
  };
  player.onplay = function () {
    btn.textContent = "❚❚";
    btn.setAttribute("aria-label", "일시정지");
  };
  player.onpause = function () {
    btn.textContent = "▶";
    btn.setAttribute("aria-label", "재생");
  };
  player.ontimeupdate = function () {
    if (player.duration) {
      fill.style.width = (player.currentTime / player.duration) * 100 + "%";
    }
  };
  player.onended = function () {
    fill.style.width = "0%";
  };
  player.onerror = function () {
    btn.textContent = "⚠ 음악을 불러올 수 없어요";
    btn.disabled = true;
    document.getElementById("favMsg").textContent =
      "음악은 파일 서버가 켜져 있어야 들을 수 있어요.";
  };
}

// [AI] Spotify 곡 재생: 공식 임베드 플레이어(작은 막대)를 카드 안에 두고,
// 재생(▶)·정지(■) 버튼으로 켜고 끔. 로그인 안 한 브라우저는 30초 미리듣기,
// Spotify 에 로그인(Premium)한 브라우저는 전곡이 재생됨
let spController = null; // 지금 카드의 컨트롤러 (카드를 넘기면 없앰)
let spToken = 0; // 카드가 바뀐 뒤 늦게 도착한 응답을 무시하기 위한 번호

function stopSpotify() {
  spToken++;
  if (spController) {
    try {
      spController.destroy();
    } catch (e) {}
    spController = null;
  }
}

function setupSpotify(sp) {
  const my = ++spToken;
  const box = document.createElement("div");
  box.className = "fav-spotify";
  box.innerHTML =
    '<div class="sp-controls">' +
    '<button class="pixel-btn" type="button" id="spPlay" disabled aria-label="재생">▶ 재생</button>' +
    '<button class="pixel-btn" type="button" id="spStop" disabled aria-label="정지">■ 정지</button>' +
    '<div class="bar"><i id="spFill"></i></div>' +
    "</div>" +
    '<div class="sp-embed"><div id="spHost"></div></div>' +
    '<p class="muted small" id="spNote">Spotify 플레이어를 불러오는 중…</p>';
  document.getElementById("favCard").appendChild(box);
  const play = document.getElementById("spPlay");
  const stop = document.getElementById("spStop");
  const fill = document.getElementById("spFill");
  const note = document.getElementById("spNote");

  loadSpotifyApi()
    .then(function (api) {
      if (my !== spToken) return; // 그 사이 다른 카드로 넘어감
      api.createController(
        document.getElementById("spHost"),
        { uri: "spotify:track:" + sp.id, width: "100%", height: 80 },
        function (ctrl) {
          if (my !== spToken) {
            ctrl.destroy();
            return;
          }
          spController = ctrl;
          play.disabled = false;
          stop.disabled = false;
          note.textContent =
            "로그인하지 않으면 30초 미리듣기, Spotify에 로그인하면 전곡이 재생돼요.";
          // [이벤트] 버튼 클릭 → 재생/정지 (사용자가 직접 누르므로 브라우저가 허용)
          play.onclick = function () {
            ctrl.togglePlay();
          };
          stop.onclick = function () {
            ctrl.pause();
            ctrl.seek(0);
            fill.style.width = "0%";
          };
          ctrl.addListener("playback_update", function (e) {
            const d = e.data;
            const playing = !d.isPaused && !d.isBuffering;
            play.textContent = playing ? "❚❚ 일시정지" : "▶ 재생";
            play.setAttribute("aria-label", playing ? "일시정지" : "재생");
            play.classList.toggle("active", playing);
            if (d.duration) {
              fill.style.width = (d.position / d.duration) * 100 + "%";
            }
          });
        },
      );
    })
    .catch(function () {
      if (my !== spToken) return;
      demoSpotify(play, stop, fill, note);
    });
}

// [AI] 데모 재생기: 인터넷·Spotify 가 없을 때 버튼 모양과 진행 막대만 보여 줌 (소리는 안 남)
function demoSpotify(play, stop, fill, note) {
  const my = spToken;
  const LEN = 30000; // 미리듣기 길이(30초)와 같게
  let timer = null;
  let pos = 0;
  document.querySelector(".sp-embed").hidden = true; // 빈 플레이어 칸 숨김
  play.disabled = false;
  stop.disabled = false;
  note.textContent =
    "데모 모드: Spotify 에 연결할 수 없어 소리는 나지 않아요. 인터넷이 되면 진짜 플레이어가 나와요.";
  function paint(on) {
    play.textContent = on ? "❚❚ 일시정지" : "▶ 재생";
    play.setAttribute("aria-label", on ? "일시정지" : "재생");
    play.classList.toggle("active", on);
    fill.style.width = (pos / LEN) * 100 + "%";
  }
  function halt() {
    clearInterval(timer);
    timer = null;
  }
  play.onclick = function () {
    if (timer) {
      halt();
      return paint(false);
    }
    if (pos >= LEN) pos = 0;
    timer = setInterval(function () {
      if (my !== spToken) return halt(); // 다른 카드로 넘어가면 멈춤
      pos += 250;
      if (pos >= LEN) {
        halt();
        pos = 0;
        return paint(false);
      }
      paint(true);
    }, 250);
    paint(true);
  };
  stop.onclick = function () {
    halt();
    pos = 0;
    paint(false);
  };
}

function renderFav() {
  // [AI] 다른 카드로 넘어가면 듣던 음악은 멈춤
  player.pause();
  player.onerror = null;
  stopSpotify();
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
  // [AI] Spotify 로 고른 곡이면 Spotify 플레이어, 아니면 올린 음악 파일 재생기
  const sp = currentCat === "music" ? spotifyTrack(item.spotify) : null;
  if (sp) {
    // 사진을 따로 올리지 않았으면 앨범 표지를 그림 칸에 사용
    if (!src && sp.img) loadFavImage(sp.img);
    setupSpotify(sp);
  } else {
    const aSrc = audioSrc(item.audio);
    if (aSrc) setupFavAudio(aSrc);
  }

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
      lockFor(800); // [AI] 이동하는 동안 한 칸 스크롤이 끼어들지 않게
      window.scrollTo({ top: top, behavior: "smooth" });
    });
  }
}

// ---------- 3. Personal 특징 플립 카드 ----------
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
blockRightClick(); // [AI]
setupStepScroll(); // [AI]
window.addEventListener("scroll", updateTimeline);
updateTimeline();
