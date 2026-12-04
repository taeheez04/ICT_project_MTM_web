// ===== [AI] 파일 서버 연결 (사진·음악 업로드, 목록, 삭제, 실시간 알림) =====
// 글자 데이터는 data.js 가 읽고 써서 서버 JSON 에 저장, 파일은 server 폴더의 Express 서버
// 웹은 서버 주소(http://localhost:5000)로만 열며, 서버가 꺼져 있으면 연결되지 않는다.

// [수업적용] 13-3 location.origin: 서버 주소 = 지금 열고 있는 주소 (웹은 서버 주소로만 연다)
function serverUrl() {
  return location.origin;
}

// [수업외] fetch·Promise(수업 외): 서버 켜짐 확인
// [fetch + Promise] 서버가 켜져 있는지 확인 (1.5초 안에 대답 없으면 꺼짐)
// force=true 면 저장된 결과를 쓰지 않고 다시 물어봄 (관리자 업로드 직전)
let serverCheck = null;
function checkServer(force) {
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

// [수업외] fetch·FormData(수업 외): 파일 업로드·목록·삭제 요청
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

// [GET] 목록 (query 로 멤버·종류 전달)
function listFiles(member, kind) {
  const q = "?member=" + member + (kind ? "&kind=" + kind : "");
  return fetch(serverUrl() + "/api/files" + q)
    .then(readJSON)
    .then(function (list) {
      list.forEach(function (f) {
        f.src = serverFileSrc(f.url);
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

// [수업확장] 13-1 createElement('script') + 13-2 onload + socket.io 연결
// [DOM] socket.io 클라이언트를 서버에서 받아 붙이기 → Promise<socket>
// <script> 를 동적으로 만들고 onload / onerror 로 성공 여부 판단
function connectSocket(room) {
  return new Promise(function (resolve, reject) {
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
      reject(new Error("실시간 연결을 할 수 없어요."));
    };
    document.head.appendChild(s);
  });
}
