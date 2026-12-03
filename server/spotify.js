// [AI] Spotify 검색 도우미 (서버에서만 키를 사용)
// Client Credentials 방식: 클라이언트 ID + 시크릿으로 토큰을 받아 /search 만 호출.
// 시크릿은 브라우저로 절대 보내지 않고, 웹은 이 서버의 /api/spotify/search 만 부름.
// 키 위치(둘 중 하나):
//   1) 환경변수 SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET
//   2) server/spotify-keys.json  {"clientId":"...","clientSecret":"..."}  (git 에 안 올라감)
const fs = require("fs");
const path = require("path");

function loadKeys() {
  let id = process.env.SPOTIFY_CLIENT_ID;
  let secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) {
    try {
      const j = JSON.parse(
        fs.readFileSync(path.join(__dirname, "spotify-keys.json"), "utf8")
      );
      id = id || j.clientId;
      secret = secret || j.clientSecret;
    } catch (e) {}
  }
  return id && secret ? { id: String(id).trim(), secret: String(secret).trim() } : null;
}

// fetchImpl 을 바꿔 끼울 수 있게 해서 키 없이도 시험 가능
function createSpotify(fetchImpl) {
  const doFetch = fetchImpl || fetch;
  let token = null;
  let expires = 0;

  async function getToken(keys) {
    if (token && Date.now() < expires - 30000) return token;
    const r = await doFetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(keys.id + ":" + keys.secret).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials"
    });
    if (!r.ok) {
      const err = new Error("Spotify 키가 올바르지 않아요.");
      err.status = 502;
      throw err;
    }
    const j = await r.json();
    token = j.access_token;
    expires = Date.now() + (j.expires_in || 3600) * 1000;
    return token;
  }

  function slim(t) {
    const imgs = (t.album && t.album.images) || [];
    // 작은 이미지(약 64~300px) 우선
    const img = (imgs[1] || imgs[0] || {}).url || "";
    return {
      id: t.id,
      name: t.name,
      artist: (t.artists || []).map((a) => a.name).join(", "),
      album: (t.album && t.album.name) || "",
      img: img,
      url: (t.external_urls && t.external_urls.spotify) || ""
    };
  }

  return {
    configured: function () {
      return !!loadKeys();
    },
    // 반환: [{id,name,artist,album,img,url}]
    search: async function (q, offset) {
      const keys = loadKeys();
      if (!keys) {
        const err = new Error("서버에 Spotify 키가 설정되지 않았어요.");
        err.status = 503;
        throw err;
      }
      const url =
        "https://api.spotify.com/v1/search?type=track&limit=10&market=KR" +
        "&offset=" + Math.min(1000, Math.max(0, parseInt(offset, 10) || 0)) + // 문서: offset 0~1000
        
        "&q=" + encodeURIComponent(q);
      let r = await doFetch(url, {
        headers: { Authorization: "Bearer " + (await getToken(keys)) }
      });
      if (r.status === 401) {
        token = null; // 만료됐으면 한 번만 다시 받아서 재시도
        r = await doFetch(url, {
          headers: { Authorization: "Bearer " + (await getToken(keys)) }
        });
      }
      if (r.status === 429) {
        // 문서: 429 응답의 Retry-After 헤더 = 기다릴 초
        const wait = r.headers && r.headers.get && r.headers.get("Retry-After");
        const err = new Error(
          "요청이 많아요. " + (wait ? wait + "초 뒤에" : "잠시 후") + " 다시 시도하세요."
        );
        err.status = 429;
        throw err;
      }
      if (!r.ok) {
        const err = new Error("Spotify 검색에 실패했어요.");
        err.status = 502;
        throw err;
      }
      const j = await r.json();
      return ((j.tracks && j.tracks.items) || []).filter(Boolean).map(slim);
    }
  };
}

module.exports = { createSpotify };
