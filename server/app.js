// MTM 파일 서버 (사진·음악 주고받기 + 방명록 실시간 알림)
// 글자 데이터는 server/data/mtmData.json 에, 파일은 uploads 폴더에 저장
//
// 수업 내용 적용
//  - ch10 express : express.static, 라우트(app.get/post/delete),
//                   req.params / req.query / req.body, res.status().json()
//  - ch10 미들웨어: morgan(로그), body-parser(json·urlencoded)
//  - socket.io    : 클라이언트 emit → 서버 on → 서버 emit → 클라이언트 on, 방(room)
//  - 그 밖        : multer(폼 파일 업로드) — 수업 외, 음악처럼 큰 파일용

// socket.io자료 require: express·socket.io 모듈 가져오기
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
const { createBackup } = require("./backup");

// 10장 express() 앱 생성 + http 서버에 socket.io 연결
const app = express();
const server = http.createServer(app);
const io = socketIO(server, { cors: { origin: "*" } });
const members = createMembers(config.ROOT);
const store = createFileStore(config);
const dataStore = createDataStore(config.DATA_DIR, config.MEMBERS);
const backup = createBackup(config, dataStore, store);

// [수업외] multer(수업 외 라이브러리): 업로드 파일을 메모리로 받기
// multer: 파일을 메모리에 받은 뒤 file-store 가 검사하고 저장
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.MAX_MB * 1024 * 1024 }
});

// 10장 morgan 미들웨어: 요청 로그 출력
// ---------- 미들웨어 ----------
app.use(morgan("dev")); // 요청마다 "GET /api/files 200 3ms" 같은 로그

// 10장 body-parser: JSON·폼 본문을 request.body 로
// body-parser: JSON 본문(사진을 글자로 바꾼 것)과 폼 본문 해석
// 사진 10MB 를 base64 로 바꾸면 약 1.4배가 되므로 여유 있게 15mb
app.use(bodyParser.json({ limit: "15mb" }));
app.use(bodyParser.urlencoded({ extended: false }));

// 10장 app.use + status(404): 서버 코드 폴더 노출 막기
// 서버 코드 폴더는 공개하지 않음 (올린 파일은 아래 /uploads 로 따로 공개)
app.use("/server", function (req, res) {
  res.status(404).json({ error: "찾을 수 없어요." });
});

// 정적 파일: 올린 파일 + 웹 전체 → http://localhost:5000/main/main.html
// 설치 폴더·서버 설정 파일은 공개하지 않음
app.use(["/node_modules", "/package.json", "/package-lock.json"], function (
  req,
  res
) {
  res.status(404).json({ error: "찾을 수 없어요." });
});
// 10장 express.static: 웹 파일·업로드 폴더 공개
app.use("/uploads", express.static(config.UPLOAD_DIR));
app.use(express.static(config.ROOT));

// 10장 app.get + response.json: 서버 켜짐 확인 API
// ---------- REST API ----------
// 서버가 켜져 있는지 확인 (웹이 업로드 버튼을 켤지 정할 때 사용)
app.get("/api/health", function (req, res) {
  res.json({ ok: true, maxMB: config.MAX_MB });
});

// 10장 RESTful GET: 전체 글자 데이터 반환
// 글자 데이터(소개·목표·방명록) — 이 서버에 저장
// [GET] 전체: 아직 저장된 게 없으면 null
app.get("/api/data", function (req, res) {
  res.json(dataStore.all());
});

// 10장 request.params(:id): 멤버 1명 데이터 반환
// [GET] 멤버 1명
app.get("/api/data/:id", function (req, res) {
  if (!config.MEMBERS.includes(req.params.id)) {
    return res.status(400).json({ error: "id=1~3 이어야 해요." });
  }
  res.json(dataStore.member(req.params.id));
});

// 값 안의 "data:image/…;base64,…" 를 uploads 파일로 저장하고 "/uploads/N/이름" 으로 바꿈
function externalize(value, member) {
  if (typeof value === "string") {
    const m = /^data:([\w/+.-]+);base64,(.+)$/s.exec(value);
    if (!m) return value;
    const r = store.save(member, m[1], Buffer.from(m[2], "base64"));
    return r.file ? r.file.url : value;
  }
  if (Array.isArray(value)) {
    return value.map(function (v) {
      return externalize(v, member);
    });
  }
  if (value && typeof value === "object") {
    const out = {};
    Object.keys(value).forEach(function (k) {
      out[k] = externalize(value[k], member);
    });
    return out;
  }
  return value;
}

// 10장 RESTful PUT + request.body: 멤버 데이터 저장
// [PUT] 멤버 1명 통째로 저장 (관리자 저장, 방문자 글 등록)
app.put("/api/data/:id", function (req, res) {
  // content.json 에는 경로만 남기도록, 글자 안에 섞인 data:… 사진·음악은 파일로 빼냄
  if (config.MEMBERS.includes(req.params.id)) {
    req.body = externalize(req.body, req.params.id);
  }
  if (!dataStore.saveMember(req.params.id, req.body)) {
    return res.status(400).json({ error: "저장할 수 없는 데이터예요." });
  }
  res.json({ ok: true });
});

// 10장 request.query(?member=&kind=): 파일 목록 필터
// [GET] 목록 — req.query: /api/files?member=1&kind=audio
app.get("/api/files", function (req, res) {
  const member = String(req.query.member || "");
  if (!config.MEMBERS.includes(member)) {
    return res.status(400).json({ error: "member=1~3 을 붙여 주세요." });
  }
  res.json(store.list(member, req.query.kind));
});

// 10장 request.params 2개: 파일 1개 정보
// [GET] 1개 정보 — req.params: /api/files/1/123-abc.jpg
app.get("/api/files/:member/:name", function (req, res) {
  const f = store.find(req.params.member, req.params.name);
  if (!f) return res.status(404).json({ error: "파일이 없어요." });
  res.json(f);
});

// 10장 status(403/201).json + socket emit: 저장 결과 응답
// 저장 공통: 주인 확인 → 저장 → 201 Created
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

// [수업확장] 10장 app.post 틀 + base64·정규식 디코딩(수업 외)
// [POST] 방법 1 — body-parser JSON 본문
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

// [수업외] multer.single(수업 외): 음악 등 큰 파일 업로드
// [POST] 방법 2 — multer: <form> 의 file 칸 + member, password 칸
app.post("/api/files/upload", upload.single("file"), function (req, res) {
  const b = req.body || {};
  if (!req.file) return res.status(400).json({ error: "파일을 골라 주세요." });
  saveFile(res, b.member, b.password, req.file.mimetype, req.file.buffer);
});

// 10장 RESTful DELETE + request.params: 파일 삭제
// [DELETE] 삭제 — 요청에 따라 인증 없음. 삭제 버튼은 관리자 화면에만 있지만
// 서버가 요청한 사람이 주인인지 확인하지는 않음
app.delete("/api/files/:member/:name", function (req, res) {
  const ok = store.remove(req.params.member, req.params.name);
  if (!ok) return res.status(404).json({ error: "파일이 없어요." });
  io.to("admin-" + req.params.member).emit("files:changed", {
    member: req.params.member
  });
  res.json({ deleted: req.params.name });
});

// 백업·복구: 헤더 x-password
// ?member=1 → 그 멤버 1명(본인 비밀번호만), member 생략 → 전체 3명(마스터만)
function backupAuth(req, res) {
  const member = req.query.member ? String(req.query.member) : "";
  const pw = req.get("x-password");
  if (member && !config.MEMBERS.includes(member)) {
    res.status(400).json({ error: "member=1~3 이어야 해요." });
    return null;
  }
  // 멤버 번호가 있으면 그 멤버 본인만, 없으면(전체 3명) 마스터만
  const ok = member ? members.checkSelf(member, pw) : members.checkMaster(pw);
  if (!ok) {
    res.status(403).json({
      error: member
        ? "이 멤버 본인 비밀번호만 쓸 수 있어요. (마스터는 전체 백업을 쓰세요)"
        : "전체 백업은 마스터 비밀번호가 필요해요."
    });
    return null;
  }
  return { member: member };
}

// [GET] 백업 zip: data/content.json(경로만) + uploads/…
app.get("/api/backup", function (req, res) {
  const a = backupAuth(req, res);
  if (!a) return;
  const stamp = new Date().toISOString().slice(0, 10);
  const name = "mtm-" + (a.member ? "member" + a.member : "all") + "-" + stamp + ".zip";
  res.set({
    "Content-Type": "application/zip",
    "Content-Disposition": 'attachment; filename="' + name + '"'
  });
  res.send(backup.build(a.member));
});

// [POST] 복구: 본문이 백업 zip. content.json 과 uploads 파일이 모두 있어야 함
app.post(
  "/api/restore",
  express.raw({ type: "*/*", limit: "500mb" }),
  function (req, res) {
    const a = backupAuth(req, res);
    if (!a) return;
    if (!Buffer.isBuffer(req.body) || !req.body.length) {
      return res.status(400).json({ error: "백업 zip 파일을 보내 주세요." });
    }
    const r = backup.restore(req.body, a.member);
    if (r.error) return res.status(400).json({ error: r.error });
    config.MEMBERS.forEach(function (m) {
      io.to("admin-" + m).emit("files:changed", { member: m });
      io.to("talk-" + m).emit("guestbook:refresh", { member: m });
    });
    res.json(r);
  }
);

// 10장 app.use + 404: 없는 API 주소 응답
// 없는 API 주소 → 404
app.use("/api", function (req, res) {
  res.status(404).json({ error: "없는 주소예요." });
});

// [수업확장] 10장 app.use 구조 + 오류 미들웨어(수업 외)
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

// 기본문법 배열 forEach/push: 멤버별 소켓 방 이름 목록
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

// [수업확장] socket.io on 구조 + socket.join 방(room, 수업 외)
io.on("connection", function (socket) {
  // 방 입장 (소통란·관리자 화면이 열릴 때)
  socket.on("join", function (data) {
    const room = String(data && data.room);
    if (ROOMS.includes(room)) socket.join(room);
  });

  // 방문자가 글을 남김 → 그 페이지 주인의 관리자 화면에 "새 글" 알림
  socket.on("guestbook:new", function (data) {
    const m = memberOf(data);
    if (m) io.to("admin-" + m).emit("guestbook:pending", { member: m });
  });

  // 주인이 수락·숨김·삭제를 저장 → 소통란 화면들이 새 목록을 다시 불러옴
  socket.on("guestbook:changed", function (data) {
    const m = memberOf(data);
    if (m) io.to("talk-" + m).emit("guestbook:refresh", { member: m });
  });
});

// socket.io자료 server.listen: 서버 실행
// node app.js 로 실행할 때만 서버 시작 (시험 코드에서 불러올 때는 시작 안 함)
// "0.0.0.0": 이 컴퓨터의 모든 네트워크 주소로 접속을 받음
// → 같은 와이파이의 다른 컴퓨터도 http://<이 컴퓨터 IP>:5000 으로 접속 가능
if (require.main === module) {
  server.listen(config.PORT, "0.0.0.0", function () {
    console.log("MTM 서버 실행");
    console.log("  이 컴퓨터     : http://localhost:" + config.PORT);
    lanAddresses().forEach(function (ip) {
      console.log("  다른 컴퓨터   : http://" + ip + ":" + config.PORT);
    });
  });
}

// [수업외] Node os 모듈(수업 외): 같은 와이파이 접속 주소 찾기
// 같은 네트워크에서 쓸 수 있는 이 컴퓨터의 IPv4 주소 목록 (os 모듈)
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

module.exports = { app, server, io };
