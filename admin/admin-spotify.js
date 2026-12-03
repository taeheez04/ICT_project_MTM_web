// ===== [AI] 좋아하는 음악: Spotify 에서 곡 찾기 (검색 + 장르별 탐색) =====
// admin.js 의 renderFavorites 가 음악 항목마다 spotifyPicker() 를 불러 씀.
// 곡을 고르면 onPick({id,name,artist,img}) 로 알려 주고, 저장은 기존 '저장' 버튼이 함.

// 장르별 탐색 버튼 (Spotify 공식 차트가 아니라 장르 검색 결과예요)
const SP_GENRES = [
  { label: "K-POP", q: 'genre:"k-pop" year:2024-2026', tag: "k-pop" },
  { label: "POP", q: "genre:pop year:2024-2026", tag: "pop" },
  { label: "HIP-HOP", q: "genre:hip-hop year:2024-2026", tag: "hip-hop" },
  { label: "R&B", q: 'genre:"r&b" year:2024-2026', tag: "r&b" },
  { label: "ROCK", q: "genre:rock year:2024-2026", tag: "rock" },
  { label: "발라드", q: "genre:k-ballad", tag: "k-ballad" }
];

function spotifyPicker(onPick) {
  const wrap = document.createElement("div");
  wrap.className = "wide sp-panel";
  wrap.innerHTML =
    '<form class="sp-form row">' +
    '<input type="text" class="sp-q" placeholder="곡 제목이나 가수를 검색" maxlength="100" aria-label="Spotify 검색어">' +
    '<button class="pixel-btn" type="submit">검색</button>' +
    "</form>" +
    '<div class="sp-genres row"><span class="muted small">장르별 탐색</span></div>' +
    '<p class="muted small sp-msg" role="status"></p>' +
    '<ul class="sp-results"></ul>' +
    '<button class="pixel-btn sp-more hidden" type="button">더 보기</button>';

  const form = wrap.querySelector(".sp-form");
  const input = wrap.querySelector(".sp-q");
  const msg = wrap.querySelector(".sp-msg");
  const list = wrap.querySelector(".sp-results");
  const more = wrap.querySelector(".sp-more");
  const genres = wrap.querySelector(".sp-genres");
  let lastQ = "";
  let offset = 0;
  let busy = false;
  let demo = false; // true: 서버·키 없음 → 샘플 곡만 검색

  const DEMO_NOTE =
    "데모 모드: 서버나 Spotify 키가 없어 샘플 곡 " +
    SPOTIFY_DEMO_TRACKS.length +
    "개 안에서만 찾아요. 진짜 검색은 server/README.md 를 보세요.";
  function say(t, bad) {
    msg.textContent = t || (demo ? DEMO_NOTE : "");
    msg.classList.toggle("warn", !!bad);
  }

  function row(t) {
    const li = document.createElement("li");
    li.className = "sp-item";
    const img = document.createElement("img");
    img.className = "thumb";
    img.alt = "";
    if (spotifyTrack({ id: t.id, img: t.img }).img) img.src = t.img;
    const info = document.createElement("div");
    info.className = "sp-info";
    const name = document.createElement("strong");
    name.textContent = t.name; // textContent: 곡 제목에 HTML 이 있어도 글자로만 표시
    const sub = document.createElement("span");
    sub.className = "muted small";
    sub.textContent = t.artist + (t.album ? " · " + t.album : "");
    info.append(name, sub);
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "pixel-btn";
    pick.textContent = "선택";
    pick.onclick = function () {
      onPick({ id: t.id, name: t.name, artist: t.artist, img: t.img });
    };
    li.append(img, info, pick);
    return li;
  }

  function run(q, append) {
    if (busy) return;
    busy = true;
    if (!append) {
      lastQ = q;
      offset = 0;
      list.innerHTML = "";
      more.classList.add("hidden");
    }
    say("검색 중…");
    (demo ? spotifyDemoSearch(lastQ) : spotifySearch(lastQ, offset))
      .then(function (tracks) {
        tracks.forEach(function (t) {
          list.appendChild(row(t));
        });
        offset += tracks.length;
        more.classList.toggle("hidden", tracks.length < 10);
        say(list.children.length ? "" : "검색 결과가 없어요. 다른 검색어를 입력해 보세요.");
      })
      .catch(function (err) {
        say(err.message, true);
      })
      .finally(function () {
        busy = false;
      });
  }

  form.onsubmit = function (e) {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return say("검색어를 입력하세요.", true);
    run(q, false);
  };
  more.onclick = function () {
    run(lastQ, true);
  };
  SP_GENRES.forEach(function (g) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pixel-btn small";
    b.textContent = g.label;
    b.onclick = function () {
      input.value = "";
      run(demo ? "tag:" + g.tag : g.q, false);
    };
    genres.appendChild(b);
  });

  // 서버에 Spotify 키가 없으면 데모 모드(샘플 곡)로 전환하고 알려 줌
  spotifyConfigured().then(function (ok) {
    if (ok) return;
    demo = true;
    wrap.classList.add("sp-demo");
    say("");
  });
  setTimeout(function () {
    input.focus();
  }, 0);
  return wrap;
}
