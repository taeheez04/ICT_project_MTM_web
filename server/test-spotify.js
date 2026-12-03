// [AI] Spotify 검색 시험: 진짜 Spotify 에 접속하지 않고 가짜 fetch 로 확인
process.env.SPOTIFY_CLIENT_ID = "id";
process.env.SPOTIFY_CLIENT_SECRET = "secret";
const { createSpotify } = require("./spotify");

let pass = 0, fail = 0;
function check(name, ok) {
  console.log((ok ? "  통과  " : "  실패  ") + name);
  ok ? pass++ : fail++;
}

(async function () {
  const calls = [];
  const fake = async function (url, opt) {
    calls.push(url);
    if (url.indexOf("/api/token") !== -1) {
      return { ok: true, status: 200, json: async () => ({ access_token: "T", expires_in: 3600 }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        tracks: {
          items: [
            {
              id: "4uLU6hMCjMI75M1A2tKUQC",
              name: "Song",
              artists: [{ name: "A" }, { name: "B" }],
              album: { name: "Al", images: [{ url: "https://i/640" }, { url: "https://i/300" }] },
              external_urls: { spotify: "https://open.spotify.com/track/x" }
            },
            null
          ]
        }
      })
    };
  };
  const sp = createSpotify(fake);
  check("키가 있으면 configured", sp.configured() === true);
  const r = await sp.search("아이유", 10);
  check("곡 1개(null 제외)", r.length === 1);
  check("가수 이름 합치기", r[0].artist === "A, B");
  check("300px 표지 사용", r[0].img === "https://i/300");
  const searchUrl = calls[calls.length - 1];
  check("limit=10, offset=10", /limit=10/.test(searchUrl) && /offset=10/.test(searchUrl));
  check("검색어 인코딩", searchUrl.indexOf(encodeURIComponent("아이유")) !== -1);
  await sp.search("x");
  check("토큰은 한 번만 받음", calls.filter((u) => /token/.test(u)).length === 1);

  const bad = createSpotify(async () => ({ ok: false, status: 400, json: async () => ({}) }));
  let msg = "";
  try { await bad.search("x"); } catch (e) { msg = e.message; }
  check("키가 틀리면 오류 안내", /키/.test(msg));

  console.log("\n" + pass + " 통과 / " + fail + " 실패");
  process.exit(fail ? 1 : 0);
})();
