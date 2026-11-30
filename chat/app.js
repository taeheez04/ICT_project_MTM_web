// [AI] MTM 소통란 실시간 채팅 서버
// 수업 socket.io 채팅 실습(chat/app.js) 구조를 그대로 확장
//   클라이언트 emit → 서버 on → 서버 emit → 클라이언트 on
// 추가한 것: 멤버별 방(room), 당사자 모드, 4대 방어 기능, JSON 파일 저장

const express = require("express");
const http = require("http");
const path = require("path");
const socketIO = require("socket.io");
const config = require("./config");
const { createStore } = require("./chat-store");

const app = express();
const server = http.createServer(app);
const io = socketIO(server);
const store = createStore(config);

// 정적 파일: 채팅 화면(src) + 기존 웹의 공통 테마(common)
app.use(express.static(path.join(__dirname, "src")));
app.use("/common", express.static(path.join(__dirname, "..", "common")));

io.on("connection", function (socket) {
  console.log("사용자 접속:", socket.id);
  let room = null; // 이 사용자가 들어간 방
  let ownerOf = null; // 당사자 로그인한 방 (없으면 null)

  // 방 입장: 해당 멤버 방의 이전 대화를 보내 줌
  socket.on("join", function (data) {
    const next = String(data && data.room);
    if (!config.ROOMS.includes(next)) return;
    if (next !== room) ownerOf = null; // 다른 방으로 가면 당사자 모드 해제
    if (room) socket.leave(room);
    room = next;
    socket.join(room);
    socket.emit("history", store.history(room));
  });

  // 당사자 모드: 비밀번호는 서버에서만 확인
  socket.on("owner-login", function (data, reply) {
    const okLogin = room && store.checkOwner(room, data && data.password);
    if (okLogin) ownerOf = room;
    if (typeof reply === "function") reply({ ok: Boolean(okLogin) });
  });

  // 메시지 받기 → 검사 → 같은 방 모두에게 보내기
  socket.on("chatting", function (data) {
    if (!room) return;
    const isOwner = ownerOf === room;
    const input = {
      room: room,
      nickname: isOwner ? ownerName(room) : data && data.nickname,
      text: data && data.text,
      replyTo: data && data.replyTo
    };
    const result = store.add(input, socket.id, isOwner);
    if (!result.ok) {
      socket.emit("chat-error", result.error); // 보낸 사람에게만
      return;
    }
    console.log("받은 메시지:", result.message.nickname, result.message.text);
    io.to(room).emit("chatting", result.message);
  });

  // 숨김 처리: 당사자만 가능
  socket.on("toggle-hidden", function (data) {
    if (!room || ownerOf !== room) {
      socket.emit("chat-error", "숨김은 당사자만 할 수 있어요.");
      return;
    }
    const m = store.toggleHidden(data && data.id, room);
    if (m) io.to(room).emit("updated", m);
  });

  socket.on("disconnect", function () {
    console.log("사용자 나감:", socket.id);
  });
});

// 방 번호 → 멤버 이름: 기존 웹의 common/data.js 를 읽어서 그대로 사용
// (이름을 두 군데에 따로 적지 않기 위해 vm 으로 data.js 실행)
const members = loadMembers();
function loadMembers() {
  const vm = require("vm");
  const fs = require("fs");
  const file = path.join(__dirname, "..", "common", "data.js");
  // data.js 가 브라우저용 window 를 쓰므로 빈 window 를 넣어 줌
  // (MTM_DB_URL 이 없으니 서버 동기화는 꺼진 상태로 실행됨)
  const ctx = { window: {} };
  try {
    const code = fs.readFileSync(file, "utf8");
    vm.runInNewContext(code + "\nthis.m = initialMembersData;", ctx);
    return ctx.m;
  } catch (e) {
    console.log("data.js 를 읽지 못해 기본 이름을 씁니다:", e.message);
    return {};
  }
}
function ownerName(room) {
  return members[room] ? members[room].name : "당사자";
}

const count = store.load();
server.listen(config.PORT, function () {
  console.log("저장된 메시지 " + count + "개 불러옴");
  console.log("server is running http://localhost:" + config.PORT);
});
