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
