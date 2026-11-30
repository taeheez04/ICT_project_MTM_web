// [AI] chat-store.js 시험 (socket.io 없이 실행 가능)
// 실행: node test-store.js
const os = require("os");
const path = require("path");
const fs = require("fs");
const config = Object.assign({}, require("./config"), {
  DATA_FILE: path.join(os.tmpdir(), "mtm-chat-test.json")
});
const { createStore } = require("./chat-store");

let fail = 0;
function check(name, cond) {
  console.log((cond ? "PASS " : "FAIL ") + name);
  if (!cond) fail++;
}

fs.writeFileSync(config.DATA_FILE, "[]");
const store = createStore(config);
store.load();
const t0 = 1000000;

let r = store.add({ room: "1", nickname: "", text: "hi" }, "a", false, t0);
check("닉네임 없으면 거부", !r.ok);
r = store.add({ room: "1", nickname: "손님", text: "   " }, "a", false, t0);
check("빈 글 거부", !r.ok);
r = store.add({ room: "9", nickname: "손님", text: "hi" }, "a", false, t0);
check("없는 방 거부", !r.ok);
r = store.add(
  { room: "1", nickname: "손님", text: "안녕 바보" },
  "a",
  false,
  t0
);
check("정상 등록 + 금칙어 치환", r.ok && r.message.text === "안녕 **");
const firstId = r.ok && r.message.id;
r = store.add(
  { room: "1", nickname: "손님", text: "또" },
  "a",
  false,
  t0 + 3000
);
check("10초 안 재작성 거부", !r.ok && r.error.includes("7초"));
r = store.add(
  { room: "1", nickname: "손님", text: "또" },
  "a",
  false,
  t0 + 10000
);
check("10초 뒤 허용", r.ok);
r = store.add(
  { room: "1", nickname: "김태희", text: "고마워요", replyTo: firstId },
  "b",
  true,
  t0 + 10001
);
check(
  "당사자 대댓글",
  r.ok && r.message.isOwner && r.message.replyTo.id === firstId
);
r = store.add(
  { room: "2", nickname: "x", text: "y", replyTo: firstId },
  "c",
  false,
  t0
);
check("다른 방 메시지에는 답글 안 붙음", r.ok && r.message.replyTo === null);
check(
  "방별 기록 분리",
  store.history("1").length === 3 && store.history("2").length === 1
);
check("숨김 토글", store.toggleHidden(firstId, "1").hidden === true);
check("다른 방 id 로는 숨김 불가", store.toggleHidden(firstId, "2") === null);
check(
  "당사자 비밀번호",
  store.checkOwner("1", "1111") && !store.checkOwner("1", "2222")
);
r = store.add(
  { room: "1", nickname: "손님", text: "x".repeat(201) },
  "d",
  false,
  t0
);
check("200자 초과 거부", !r.ok);

// 저장 파일 확인 (writeFile 이 비동기라 잠시 기다림)
setTimeout(function () {
  const again = createStore(config);
  check("파일에서 다시 불러오기", again.load() === 4);
  fs.unlinkSync(config.DATA_FILE);
  console.log(fail ? fail + "개 실패" : "모두 통과");
  process.exit(fail ? 1 : 0);
}, 300);
