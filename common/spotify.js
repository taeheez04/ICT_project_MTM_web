// ===== [AI] Spotify 공통 도우미 (관리자 검색 + 소개 페이지 재생에서 같이 씀) =====
// 저장 형태: 좋아하는 것 항목의 spotify = { id, name, artist, img }
// 재생은 Spotify 공식 임베드 플레이어를 쓰고, 검색은 이 프로젝트 서버가 대신 Spotify 에 물어봄.

// [AI] 저장된 값을 믿지 않고 한 번 걸러서 안전한 값만 돌려줌 (없으면 null)
// id 는 Spotify 곡 번호(영문·숫자 22자)만 허용 → 임베드 주소에 이상한 글자가 못 들어옴
function spotifyTrack(sp) {
  if (!sp || typeof sp !== "object") return null;
  if (typeof sp.id !== "string" || !/^[A-Za-z0-9]{22}$/.test(sp.id)) return null;
  return {
    id: sp.id,
    name: typeof sp.name === "string" ? sp.name : "",
    artist: typeof sp.artist === "string" ? sp.artist : "",
    img:
      typeof sp.img === "string" && /^https:\/\/[\w.-]+\//.test(sp.img)
        ? sp.img
        : ""
  };
}


// ===== [AI] 데모 모드 (서버·키·인터넷이 없을 때 화면만 확인하는 용도) =====
// 진짜 Spotify 검색 대신 아래 샘플 곡 안에서만 찾고, 재생은 가짜 진행 막대로 보여 줌.
// 서버를 켜고 Spotify 키를 넣으면 자동으로 진짜 검색·재생으로 바뀜.
const SPOTIFY_DEMO_TRACKS = [
  { id: "0VjIjW4GlUZAMYd2vXMi3b", name: "Blinding Lights", artist: "The Weeknd", album: "After Hours", tags: ["pop", "r&b"] },
  { id: "7qiZfU4dY1lWllzX7mPBI3", name: "Shape of You", artist: "Ed Sheeran", album: "÷", tags: ["pop"] },
  { id: "5ChkMS8OtdzJeqyybCc9R5", name: "Billie Jean", artist: "Michael Jackson", album: "Thriller", tags: ["pop", "r&b"] },
  { id: "003vvx7Niy0yvhvHt4a68B", name: "Mr. Brightside", artist: "The Killers", album: "Hot Fuss", tags: ["rock"] },
  { id: "7tFiyTwD0nx5a1eklYtX2J", name: "Bohemian Rhapsody", artist: "Queen", album: "A Night at the Opera", tags: ["rock"] },
  { id: "4saklk6nie3yiGePpBwUoc", name: "Dynamite", artist: "BTS", album: "Dynamite", tags: ["k-pop", "pop"] },
  { id: "2tpWsVSb9UEmDRxAl1zhX1", name: "Sicko Mode", artist: "Travis Scott", album: "Astroworld", tags: ["hip-hop"] },
  { id: "1BxfuPKGuaTgP7aM0Bbdwr", name: "Cruel Summer", artist: "Taylor Swift", album: "Lover", tags: ["pop"] }
];

// 데모 검색: 제목·가수에 검색어가 들어 있거나, 장르 태그가 같은 곡 (태그는 'tag:' 로 전달)
function spotifyDemoSearch(q) {
  const m = /^tag:(.+)$/.exec(q);
  const word = q.toLowerCase();
  return Promise.resolve(
    SPOTIFY_DEMO_TRACKS.filter(function (t) {
      if (m) return t.tags.indexOf(m[1]) !== -1;
      return (t.name + " " + t.artist).toLowerCase().indexOf(word) !== -1;
    }).map(function (t) {
      return { id: t.id, name: t.name, artist: t.artist, album: t.album, img: "" };
    })
  );
}

// [fetch] 서버에 곡 검색을 부탁 → Promise<[{id,name,artist,album,img}]>
function spotifySearch(q, offset) {
  if (typeof onServerPage === "function" && !onServerPage()) {
    return Promise.reject(
      new Error("서버 주소(http://localhost:5000)로 열어야 검색할 수 있어요.")
    );
  }
  const url =
    serverUrl() +
    "/api/spotify/search?q=" +
    encodeURIComponent(q) +
    "&offset=" +
    (offset || 0);
  return fetch(url)
    .then(readJSON)
    .then(function (body) {
      return body.tracks;
    });
}

// [fetch] 서버에 Spotify 키가 들어 있는지 → Promise<boolean>
function spotifyConfigured() {
  if (typeof onServerPage === "function" && !onServerPage()) {
    return Promise.resolve(false);
  }
  return fetch(serverUrl() + "/api/spotify/status")
    .then(readJSON)
    .then(function (b) {
      return !!b.configured;
    })
    .catch(function () {
      return false;
    });
}

// [AI] Spotify 임베드 IFrame API 를 한 번만 불러오기 → Promise<IFrameAPI>
let spotifyApiPromise = null;
function loadSpotifyApi() {
  if (spotifyApiPromise) return spotifyApiPromise;
  spotifyApiPromise = new Promise(function (resolve, reject) {
    const timer = setTimeout(function () {
      spotifyApiPromise = null; // 다음에 다시 시도할 수 있게
      reject(new Error("Spotify 플레이어를 불러오지 못했어요. 인터넷을 확인하세요."));
    }, 10000);
    window.onSpotifyIframeApiReady = function (api) {
      clearTimeout(timer);
      resolve(api);
    };
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    s.onerror = function () {
      clearTimeout(timer);
      spotifyApiPromise = null;
      reject(new Error("Spotify 플레이어를 불러오지 못했어요. 인터넷을 확인하세요."));
    };
    document.head.appendChild(s);
  });
  return spotifyApiPromise;
}
