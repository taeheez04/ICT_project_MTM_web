// MTM 파일 서버 (사진·음악 주고받기 + 방명록 실시간 알림)
// 글자 데이터는 server/data/mtmData.json 에, 파일은 uploads 폴더에 저장
//

const express = require("express");
const http = require("http");
const bodyParser = require("body-parser");
const morgan = require("morgan");
const multer = require("multer");
const socketIO = require("socket.io");

const config = require("./config");
const { createMembers } = require("./members");
const { createFileStore } = require("./file-store");
const { createDataStore } = require("./data-store");

// 10장 express() 앱 생성 + http 서버에 socket.io 연결
const app = express();
const server = http.createServer(app);
const io = socketIO(server);
const members = createMembers(config.ROOT);
const store = createFileStore(config);
const dataStore = createDataStore(config.DATA_DIR, config.MEMBERS);

// multer(수업 외): 파일을 메모리에 받으면 file-store 가 검사해 저장
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.MAX_MB * 1024 * 1024 }
});

// ---------- 미들웨어 ----------
app.use(morgan("dev")); // 10장 morgan: 요청 로그

// 10장 body-parser: JSON 본문을 req.body 로
// 사진 10MB 를 base64 로 바꾸면 약 1.4배가 되므로 여유 있게 15mb
app.use(bodyParser.json({ limit: "15mb" }));

// 서버 코드·설치 폴더·설정 파일은 공개하지 않음
app.use(["/server", "/node_modules", "/package.json", "/package-lock.json"], function (
  req,
  res
) {
  res.status(404).json({ error: "찾을 수 없어요." });
});
// 10장 express.static: 올린 파일 + 웹 전체 공개
app.use("/uploads", express.static(config.UPLOAD_DIR));
app.use(express.static(config.ROOT));

// ---------- REST API ----------

// 10장 GET: 전체 글자 데이터 (저장된 게 없으면 null)
app.get("/api/data", function (req, res) {
  res.json(dataStore.all());
});

// 10장 req.params(:id): 멤버 1명
app.get("/api/data/:id", function (req, res) {
  if (!config.MEMBERS.includes(req.params.id)) {
    return res.status(400).json({ error: "id=1~3 이어야 해요." });
  }
  res.json(dataStore.member(req.params.id));
});

// 10장 PUT + req.body: 멤버 1명 통째로 저장
app.put("/api/data/:id", function (req, res) {
  if (!dataStore.saveMember(req.params.id, req.body)) {
    return res.status(400).json({ error: "저장할 수 없는 데이터예요." });
  }
  res.json({ ok: true });
});

// 10장 POST + req.body: 방명록 글 하나만 추가(대기) → 주인 관리자 화면에 socket.emit
app.post("/api/data/:id/guestbook", function (req, res) {
  const id = req.params.id;
  const member = config.MEMBERS.includes(id) && dataStore.member(id);
  const nickname = String(req.body.nickname || "").trim().slice(0, 12);
  const content = String(req.body.content || "").trim().slice(0, 200);
  if (!member || !nickname || !content) {
    return res.status(400).json({ error: "등록할 수 없는 글이에요." });
  }
  member.guestbook = (member.guestbook || []).concat({
    id: "c" + Date.now(),
    nickname: nickname,
    content: content,
    createdAt: String(req.body.createdAt || "").slice(0, 16),
    isHidden: false,
    status: "pending",
    replies: []
  });
  dataStore.saveMember(id, member);
  io.to("admin-" + id).emit("guestbook:pending", { member: id });
  res.status(201).json({ ok: true });
});

// 10장 req.query: 파일 목록 (?member=1&kind=audio)
app.get("/api/files", function (req, res) {
  const member = String(req.query.member || "");
  if (!config.MEMBERS.includes(member)) {
    return res.status(400).json({ error: "member=1~3 을 붙여 주세요." });
  }
  res.json(store.list(member, req.query.kind));
});

// 10장 req.params 2개: 파일 1개 정보
app.get("/api/files/:member/:name", function (req, res) {
  const f = store.find(req.params.member, req.params.name);
  if (!f) return res.status(404).json({ error: "파일이 없어요." });
  res.json(f);
});

// 10장 status().json(): 주인 확인 → 저장 → 201
function saveFile(res, member, password, mime, buffer) {
  if (!members.checkOwner(member, password)) {
    return res
      .status(403)
      .json({ error: "페이지 주인(또는 마스터) 비밀번호가 맞지 않아요." });
  }
  const result = store.save(String(member), mime, buffer);
  if (result.error) return res.status(400).json({ error: result.error });
  console.log("업로드:", members.name(member), result.file.name);
  io.to("admin-" + member).emit("files:changed", { member: String(member) });
  res.status(201).json(result.file);
}

// 10장 POST 방법 1: JSON 본문의 base64 사진
//   { member, password, data: "data:image/jpeg;base64,..." }
app.post("/api/files", function (req, res) {
  const b = req.body || {};
  const match = /^data:([\w/+.-]+);base64,(.+)$/.exec(String(b.data || ""));
  if (!match) return res.status(400).json({ error: "파일 내용이 없어요." });
  saveFile(
    res,
    b.member,
    b.password,
    match[1],
    Buffer.from(match[2], "base64")
  );
});

// POST 방법 2: multer 폼 업로드 (file, member, password)
app.post("/api/files/upload", upload.single("file"), function (req, res) {
  const b = req.body || {};
  if (!req.file) return res.status(400).json({ error: "파일을 골라 주세요." });
  saveFile(res, b.member, b.password, req.file.mimetype, req.file.buffer);
});

// 10장 DELETE: 파일 삭제. 인증이 없어 서버는 주인인지 확인하지 않음
app.delete("/api/files/:member/:name", function (req, res) {
  const ok = store.remove(req.params.member, req.params.name);
  if (!ok) return res.status(404).json({ error: "파일이 없어요." });
  io.to("admin-" + req.params.member).emit("files:changed", {
    member: req.params.member
  });
  res.json({ deleted: req.params.name });
});

// 10장 app.use: 없는 API 주소 → 404
app.use("/api", function (req, res) {
  res.status(404).json({ error: "없는 주소예요." });
});

// 오류 처리 미들웨어 (인자 4개): 너무 큰 파일 등
app.use(function (err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "잘못된 데이터예요." });
  }
  if (err.code === "LIMIT_FILE_SIZE" || err.type === "entity.too.large") {
    return res
      .status(413)
      .json({ error: config.MAX_MB + "MB 이하의 파일만 올릴 수 있어요." });
  }
  console.error(err);
  res.status(500).json({ error: "서버 오류가 났어요." });
});

// ---------- socket.io: 방명록 실시간 알림 ----------
// 방 이름: "talk-1"(소통란 보는 사람들), "admin-1"(1번 주인의 관리자 화면)
const ROOMS = [];
config.MEMBERS.forEach(function (id) {
  ROOMS.push("talk-" + id, "admin-" + id);
});

function memberOf(data) {
  const m = String(data && data.member);
  return config.MEMBERS.includes(m) ? m : null;
}

io.on("connection", function (socket) {
  // 방 입장 (소통란·관리자 화면이 열릴 때)
  socket.on("join", function (data) {
    const room = String(data && data.room);
    if (ROOMS.includes(room)) socket.join(room);
  });

  // 주인이 수락·숨김·삭제를 저장 → 소통란 화면들이 새 목록을 다시 불러옴
  socket.on("guestbook:changed", function (data) {
    const m = memberOf(data);
    if (m) io.to("talk-" + m).emit("guestbook:refresh", { member: m });
  });
});

// "0.0.0.0": 같은 와이파이의 다른 컴퓨터도 접속 가능
if (require.main === module) {
  server.listen(config.PORT, "0.0.0.0", function () {
    console.log("MTM 서버 실행");
    console.log("  이 컴퓨터     : http://localhost:" + config.PORT);
    lanAddresses().forEach(function (ip) {
      console.log("  다른 컴퓨터   : http://" + ip + ":" + config.PORT);
    });
  });
}

// os 모듈(수업 외): 이 컴퓨터의 IPv4 주소 목록
function lanAddresses() {
  const nets = require("os").networkInterfaces();
  const out = [];
  Object.keys(nets).forEach(function (name) {
    nets[name].forEach(function (n) {
      if (n.family === "IPv4" && !n.internal) out.push(n.address);
    });
  });
  return out;
}
