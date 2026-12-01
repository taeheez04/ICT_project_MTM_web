// ===== [AI] 파일 서버 연결 (사진·음악 업로드, 목록, 삭제, 실시간 알림) =====
// 글자 데이터는 data.js(Firebase), 파일은 server 폴더의 Express 서버
// 서버가 꺼져 있어도 웹은 그대로 동작하고, 파일 기능만 꺼진다.

// 웹을 서버 주소로 열었으면 그 주소, 파일(file://)로 열었으면 config 의 주소
function serverUrl() {
  if (onServerPage()) return location.origin;
  return typeof MTM_SERVER === "string" ? MTM_SERVER.replace(/\/+$/, "") : "";
}

// [BOM] location: 지금 페이지를 파일 서버(localhost:5000)로 열었는지
// 파일(file://)로 열었을 때는 서버를 찾지 않음 → 서버가 꺼져 있어도
// F12 콘솔에 연결 실패 오류가 생기지 않게 하기 위함
function onServerPage() {
  return /^https?:$/.test(location.protocol) && location.port === "5000";
}

// 서버에 저장된 파일 경로(/uploads/...)를 미리보기용 주소로
function fileUrl(path) {
  return serverFileSrc(path);
}

// [fetch + Promise] 서버가 켜져 있는지 확인 (1.5초 안에 대답 없으면 꺼짐)
// force=true 면 저장된 결과를 쓰지 않고 다시 물어봄 (관리자 업로드 직전)
let serverCheck = null;
function checkServer(force) {
  if (!onServerPage()) return Promise.resolve(false);
  if (serverCheck && !force) return serverCheck; // 보통은 한 번만 확인
  const ctrl = new AbortController();
  const timer = setTimeout(function () {
    ctrl.abort();
  }, 1500);
  serverCheck = fetch(serverUrl() + "/api/health", { signal: ctrl.signal })
    .then(function (res) {
      return res.ok;
    })
    .catch(function () {
      return false;
    })
    .finally(function () {
      clearTimeout(timer);
    });
  return serverCheck;
}

// 서버 대답 처리: 실패면 서버가 보낸 안내 문구로 오류
function readJSON(res) {
  return res.json().then(function (body) {
    if (!res.ok) throw new Error(body.error || "HTTP " + res.status);
    return body;
  });
}

// 방법 1 [body-parser JSON]: 사진을 글자(dataURL)로 보내기
function uploadDataUrl(member, password, dataUrl) {
  return fetch(serverUrl() + "/api/files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ member: member, password: password, data: dataUrl })
  }).then(readJSON);
}

// 방법 2 [multer FormData]: 음악처럼 큰 파일을 그대로 보내기
function uploadForm(member, password, file) {
  const form = new FormData();
  form.append("member", member);
  form.append("password", password);
  form.append("file", file);
  return fetch(serverUrl() + "/api/files/upload", {
    method: "POST",
    body: form
  }).then(readJSON);
}

// 파일 종류에 맞게 골라서 올리기 → { url("/uploads/..." 경로), kind, ... }
// base 에는 이 경로만 저장 → 다른 컴퓨터에서도 그 컴퓨터가 접속한 서버로 열림
// 사진은 먼저 줄여서(common.js resizeImageFile) JSON 으로, 음악은 폼으로
function uploadFile(member, password, file, photoSize) {
  let job;
  if (/^image\//.test(file.type)) {
    job = resizeImageFile(file, photoSize || 480).then(function (dataUrl) {
      return uploadDataUrl(member, password, dataUrl);
    });
  } else if (/^audio\//.test(file.type)) {
    job = uploadForm(member, password, file);
  } else {
    return Promise.reject(new Error("사진이나 음악 파일만 올릴 수 있어요."));
  }
  return job;
}

// [GET] 목록 (query 로 멤버·종류 전달)
function listFiles(member, kind) {
  const q = "?member=" + member + (kind ? "&kind=" + kind : "");
  return fetch(serverUrl() + "/api/files" + q)
    .then(readJSON)
    .then(function (list) {
      // url 은 base 와 비교할 경로 그대로, src 는 화면 표시용 주소
      list.forEach(function (f) {
        f.src = fileUrl(f.url);
      });
      return list;
    });
}

// [DELETE] 삭제 (params 로 멤버·파일이름 전달)
function deleteFile(member, name) {
  return fetch(
    serverUrl() + "/api/files/" + member + "/" + encodeURIComponent(name),
    { method: "DELETE" }
  ).then(readJSON);
}

// 이 서버에 올린 파일 주소인지 (삭제할 때 다른 곳의 사진은 건드리지 않게)
function isServerFile(url) {
  return typeof url === "string" && url.indexOf("/uploads/") !== -1;
}

// [DOM] socket.io 클라이언트를 서버에서 받아 붙이기 → Promise<socket|null>
// <script> 를 동적으로 만들고 onload / onerror 로 성공 여부 판단
function connectSocket(room) {
  return checkServer().then(function (on) {
    if (!on) return null;
    return new Promise(function (resolve) {
      function start() {
        const socket = io(serverUrl());
        socket.emit("join", { room: room }); // 방 입장
        resolve(socket);
      }
      if (window.io) return start();
      const s = document.createElement("script");
      s.src = serverUrl() + "/socket.io/socket.io.js";
      s.onload = start;
      s.onerror = function () {
        resolve(null);
      };
      document.head.appendChild(s);
    });
  });
}
