// ===== 파일 서버 연결 (사진·음악 업로드, 목록, 삭제, 실시간 알림) =====
// 글자 데이터는 data.js 가 읽고 써서 서버 JSON 에 저장, 파일은 server 폴더의 Express 서버

// 13-3 location.origin: 서버 주소 = 지금 열고 있는 주소
function serverUrl() {
  return location.origin;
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

// 13-1 createElement('script') + 13-2 onload·onerror
// socket.io 클라이언트를 서버에서 받아 연결 → Promise<socket>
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
