// ===== [AI] 관리자: 파일 서버 + 새 글 실시간 알림 =====
// - 사진·음악 업로드는 페이지 주인 계정과 마스터(0000)
// - 서버가 켜져 있으면 server/uploads 에 저장하고 데이터에는 주소만 저장
// - 서버가 닫혀 있으면 모든 '사진·자료 올리기' 버튼을 503 표시로 막음
// - socket.io: 새 글 알림 받기 / 저장 후 소통란 화면에 갱신 알리기
// admin.js 다음에 불러오므로 data, currentId, isMaster, markDirty 등을 쓴다.

let adminSocket = null;
let joinedRoom = "";
let adminConnecting = false; // 연결 중에 또 만들지 않게
let serverOn = null; // null: 확인 중, true: 켜짐, false: 닫힘
let shownFiles = null; // 서버에서 받은 목록 { member, files }

// 서버가 응답하지 않을 때 보여 줄 표시
// 404 는 "서버는 켜져 있는데 주소가 없음"이라, 서버가 아예 닫힌 경우를 구분하려고
// 503 을 붙여 보여 줌 (서버가 대답하지 않을 때 화면에만 쓰는 안내 문구이고, 실제 HTTP 응답이 아님)
const CLOSED_TEXT = "⚠ 서버 닫힘 (503)";
const CLOSED_HELP =
  "파일 서버가 닫혀 있어요 (503). 프로젝트 폴더에서 npm start 후 " +
  "http://localhost:5000 으로 다시 여세요.";

// [수업적용] 13-1 disabled/textContent: 서버 상태에 따라 버튼 막기
// 업로드 버튼 1개의 상태: 서버 닫힘이면 누를 수 없게
function applyUploadState(btn) {
  const label = btn.dataset.label;
  if (serverOn !== true) {
    btn.disabled = true;
    btn.textContent = serverOn === null ? "서버 확인 중…" : CLOSED_TEXT;
    btn.title = serverOn === null ? "" : CLOSED_HELP;
  } else {
    btn.disabled = false;
    btn.textContent = label;
    btn.title = "";
  }
}
function refreshUploadButtons() {
  document.querySelectorAll(".upload-btn").forEach(applyUploadState);
}

// [수업외] Promise·fetch(수업 외): 서버 켜짐 확인 후 버튼 갱신
// 서버 상태를 다시 확인하고 버튼들에 반영 → Promise<boolean>
function updateServerState() {
  return checkServer(true).then(function (on) {
    serverOn = on;
    refreshUploadButtons();
    return on;
  });
}

// [수업적용] 13-1 createElement(input file) + 13-2 onclick: 올리기 버튼
// [AI] 자료 올리기 버튼 만들기 (숨긴 file 입력 + 버튼)
// accept: "image/*" 또는 "image/*,audio/*"
// edit : 사진 편집 창 설정 { title, ratios, size } (image-editor.js)
// onDone(up): 올리기에 성공하면 { url, kind } 를 받아 화면 데이터에 넣음
function uploadBtn(label, accept, edit, onDone) {
  const wrap = document.createElement("span");
  const file = document.createElement("input");
  file.type = "file";
  file.accept = accept;
  file.className = "hidden";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pixel-btn upload-btn";
  btn.dataset.label = label;
  btn.onclick = function () {
    file.click();
  };
  // [수업외] Promise(수업 외): 고른 파일 업로드 처리
  file.onchange = function () {
    const fl = this.files[0];
    this.value = "";
    if (!fl) return;
    btn.disabled = true;
    btn.textContent = "올리는 중…";
    adminUpload(fl, edit)
      .then(onDone)
      .catch(function (err) {
        if (!err.cancel) alert(err.message); // 편집 창 '취소'는 조용히
      })
      .then(function () {
        applyUploadState(btn);
      });
  };
  applyUploadState(btn);
  wrap.appendChild(file);
  wrap.appendChild(btn);
  return wrap;
}

// [수업외] Promise·FileReader·fetch(수업 외): 편집 후 업로드
// 업로드 공통 → Promise<{ url, kind }>  (서버가 닫혀 있으면 올리지 않음)
// 사진: 편집 창에서 자르기·크기 조절 → JSON(body-parser) 으로 전송
// 음악: 그대로 폼(multer) 으로 전송
function adminUpload(file, edit) {
  return updateServerState().then(function (on) {
    if (!on) throw new Error(CLOSED_HELP);
    let job;
    if (/^image\//.test(file.type)) {
      job = editImage(file, edit).then(function (dataUrl) {
        return uploadDataUrl(currentId, ownerPassword, dataUrl);
      });
    } else if (/^audio\//.test(file.type)) {
      job = uploadForm(currentId, ownerPassword, file);
    } else {
      throw new Error("사진이나 음악 파일만 올릴 수 있어요.");
    }
    return job
      .then(function (f) {
        renderFiles();
        return f;
      })
      .catch(function (err) {
        // 올리는 도중 서버가 꺼진 경우(fetch 자체 실패)
        if (err instanceof TypeError) {
          serverOn = false;
          refreshUploadButtons();
          throw new Error(CLOSED_HELP);
        }
        throw err;
      });
  });
}

// 사진 편집 창 설정: 쓰이는 곳마다 비율·크기를 다르게
const EDIT_AVATAR = { title: "프로필 사진 편집", ratios: [1], size: 480 };
const EDIT_STORY = {
  title: "스토리 사진 편집",
  ratios: [16 / 9, 4 / 3, 1, "orig"],
  size: 1280
};
// 좋아하는 것 카드의 그림 칸이 정사각형이라 1:1
const EDIT_FAV = { title: "좋아하는 것 사진 편집", ratios: [1], size: 800 };

// [수업적용] 기본문법 객체·배열: 파일이 쓰이는 곳 찾기
// 이 주소를 지금 쓰고 있는 곳 (삭제할 때 같이 비우기 위해)
// 예전 방식 전체 주소(http://localhost:5000/uploads/..)도 같은 파일로 봄
function sameFile(a, b) {
  return (
    Boolean(a) &&
    serverFileSrc(a) !== "" &&
    serverFileSrc(a) === serverFileSrc(b)
  );
}
function usagesOf(url) {
  const m = data[currentId];
  const out = [];
  if (sameFile(m.avatar, url))
    out.push({ obj: m, key: "avatar", label: "프로필" });
  m.story.forEach(function (st) {
    if (sameFile(st.img, url))
      out.push({ obj: st, key: "img", label: st.stage });
  });
  ["food", "music", "hobby"].forEach(function (cat) {
    m.favorites[cat].forEach(function (f) {
      ["img", "audio"].forEach(function (key) {
        if (sameFile(f[key], url))
          out.push({ obj: f, key: key, label: f.title });
      });
    });
  });
  return out;
}

// [수업적용] 기본문법 조건·산술: 바이트를 KB/MB 로
function sizeText(bytes) {
  return bytes > 1024 * 1024
    ? (bytes / 1024 / 1024).toFixed(1) + "MB"
    : Math.ceil(bytes / 1024) + "KB";
}

// [수업외] Promise·fetch(수업 외): 서버 파일 목록 받기
// [GET] 서버 파일 목록 그리기 (등록은 각 항목 안의 올리기 버튼에서)
function renderFiles() {
  joinAdminRoom();
  const note = $("fileNote");
  const ul = $("fileList");
  ul.innerHTML = "";
  updateServerState().then(function (on) {
    if (!on) {
      note.textContent = onServerPage()
        ? CLOSED_HELP
        : "⚠ 파일 올리기는 서버를 켜고 " +
          MTM_SERVER +
          "/admin/hideonweb.html 로 열어야 할 수 있어요. (503)";
      return;
    }
    note.textContent = "";
    const member = currentId;
    listFiles(member)
      .then(function (files) {
        if (member !== currentId) return; // 그사이 멤버를 바꿨으면 버림
        shownFiles = { member: member, files: files };
        drawFiles();
      })
      .catch(function (err) {
        note.textContent = "목록을 받지 못했어요: " + err.message;
      });
  });
}

// 목록의 묶음 (위에서부터 이 순서). sub 는 좋아하는 것 안의 작은 소제목
const FAV_TITLE = "Favorites · 좋아하는 것";
const FILE_GROUPS = [
  { title: "프로필" },
  { title: "Story · 생애 타임라인" },
  { title: FAV_TITLE, sub: "🍔 음식" },
  { title: FAV_TITLE, sub: "🎵 음악" },
  { title: FAV_TITLE, sub: "🎮 취미" },
  { title: "사용 안 하는 파일" }
];
const G_FOOD = 2;
const G_MUSIC = 3;
const G_UNUSED = 5;

// [수업적용] 기본문법 배열 map/sort: 파일 목록 정렬
// 정렬: 묶음별(프로필 → 스토리 → 음식 → 음악 → 취미 → 안 쓰는 파일),
// 묶음 안에서는 사진 먼저 그다음 음원, 각각 소개 페이지의 위 → 아래 순서.
// 좋아하는 것에 붙은 음원은 어느 칸에 있든 "음악" 묶음에 모음
// 반환: [{ file, group }] (group 은 FILE_GROUPS 의 번호)
function sortFiles(files) {
  const m = data[currentId];
  const order = [{ url: m.avatar, group: 0 }];
  m.story.forEach(function (st) {
    order.push({ url: st.img, group: 1 });
  });
  ["food", "music", "hobby"].forEach(function (cat, n) {
    m.favorites[cat].forEach(function (f) {
      order.push({ url: f.img, group: G_FOOD + n });
      order.push({ url: f.audio, group: G_MUSIC });
    });
  });
  return files
    .map(function (f) {
      const i = order.findIndex(function (o) {
        return sameFile(o.url, f.url);
      });
      return { file: f, group: i === -1 ? G_UNUSED : order[i].group, rank: i };
    })
    .sort(function (a, b) {
      return (
        a.group - b.group ||
        (a.file.kind === "audio") - (b.file.kind === "audio") ||
        a.rank - b.rank
      );
    });
}

// [수업적용] 13-1 createElement/appendChild: 소제목·목록 그리기
// 목록에 소제목 한 줄 넣기
function addGroupTitle(ul, text, cls) {
  const li = document.createElement("li");
  li.className = cls;
  li.textContent = text;
  ul.appendChild(li);
}

// 받아 둔 목록을 지금 작업본 순서로 그리기 (순서·사용처를 바꾸면 다시 부름)
function drawFiles() {
  if (!shownFiles || shownFiles.member !== currentId) return;
  const ul = $("fileList");
  ul.innerHTML = "";
  if (!shownFiles.files.length) {
    ul.innerHTML =
      '<li><span class="muted">아직 등록한 파일이 없어요.</span></li>';
  }
  let lastGroup = -1;
  let lastTitle = "";
  sortFiles(shownFiles.files).forEach(function (x) {
    // 묶음이 바뀌는 곳에 소제목 (파일이 없는 묶음은 건너뜀)
    if (x.group !== lastGroup) {
      const g = FILE_GROUPS[x.group];
      if (g.title !== lastTitle) addGroupTitle(ul, g.title, "file-group");
      if (g.sub) addGroupTitle(ul, g.sub, "file-sub");
      lastGroup = x.group;
      lastTitle = g.title;
    }
    ul.appendChild(fileItem(x.file));
  });
}

// [수업적용] 13-1 createElement(img)/textContent: 파일 한 줄 만들기
// 파일 1줄: 미리보기 + 정보 + 쓰는 곳 + 삭제
function fileItem(f) {
  const li = document.createElement("li");
  li.className = "file-item";
  let preview;
  if (f.kind === "audio") {
    preview = document.createElement("audio");
    preview.controls = true;
    preview.preload = "none";
    preview.className = "mini-audio";
  } else {
    preview = document.createElement("img");
    preview.className = "thumb";
    preview.alt = "";
  }
  preview.src = f.src;
  li.appendChild(preview);

  const used = usagesOf(f.url);
  const info = document.createElement("span");
  info.textContent =
    (f.kind === "audio" ? "🎵 " : "🖼 ") +
    sizeText(f.size) +
    " · " +
    f.uploadedAt.slice(0, 10) +
    (used.length
      ? " · 사용 중: " +
        used
          .map(function (u) {
            return u.label;
          })
          .join(", ")
      : "");
  li.appendChild(info);

  // [수업적용] 13-2 onclick + confirm: 삭제 확인
  // [DELETE] 요청에 따라 비밀번호 검사(인증) 없이 삭제. 버튼은 관리자 화면에만
  // 있지만 서버가 주인인지 확인하지는 않음
  li.appendChild(
    smallBtn("삭제", "danger", function () {
      const msg = used.length
        ? "쓰고 있는 파일이에요. 삭제하면 그 자리에서도 빠져요. 삭제할까요?"
        : "이 파일을 서버에서 삭제할까요?";
      if (!confirm(msg)) return;
      // [수업확장] Promise(수업 외) 후 13-1 removeChild/parentElement
      deleteFile(currentId, f.name)
        .then(function () {
          // [DOM] removeChild + parentElement: 지운 파일 줄만 바로 빼기
          // (실시간 알림으로 목록이 먼저 다시 그려졌으면 이미 빠져 있음)
          if (li.parentElement) li.parentElement.removeChild(li);
          if (shownFiles) {
            shownFiles.files = shownFiles.files.filter(function (x) {
              return x.name !== f.name;
            });
          }
          if (used.length) {
            used.forEach(function (u) {
              u.obj[u.key] = "";
            });
            markDirty(); // 주소를 비웠으니 저장 필요
            setStatus("파일을 지웠어요. 저장을 눌러 반영하세요.", "");
            renderAll(); // 프로필·좋아하는 것 화면도 갱신
          } else {
            drawFiles(); // 빈 묶음의 소제목 정리
          }
        })
        .catch(function (err) {
          alert("삭제하지 못했어요: " + err.message);
        });
    })
  );
  return li;
}

// [수업확장] socket.io emit/on(수업) + Promise·classList(수업 외)
// ---------- socket.io ----------
// 관리자 화면이 보고 있는 멤버의 방에 들어가기 (마스터가 멤버를 바꾸면 다시)
function joinAdminRoom() {
  const room = "admin-" + currentId;
  if (room === joinedRoom) return;
  joinedRoom = room;
  $("liveBanner").classList.add("hidden");
  if (adminSocket) {
    adminSocket.emit("join", { room: room });
    return;
  }
  if (adminConnecting) return; // 연결되면 마지막으로 고른 방에 들어감
  adminConnecting = true;
  connectSocket(room).then(function (s) {
    adminConnecting = false;
    if (!s) {
      joinedRoom = ""; // 실패하면 다음에 다시 시도
      return;
    }
    adminSocket = s;
    if (joinedRoom !== room) s.emit("join", { room: joinedRoom });
    // 서버 emit("guestbook:pending") → 여기 on: 새 글 도착 표시
    s.on("guestbook:pending", function (d) {
      if (String(d.member) === String(currentId)) {
        $("liveBanner").classList.remove("hidden");
      }
    });
    // 다른 창에서 파일을 올리거나 지우면 목록 갱신
    s.on("files:changed", function (d) {
      if (String(d.member) === String(currentId)) renderFiles();
    });
  });
}

// [수업외] onclick 외 fetch·Promise(수업 외): 방명록 새로 받기
// "불러오기": 서버에서 방명록만 새로 받아 작업본에 넣기
$("liveLoad").addEventListener("click", function () {
  if (dirty && !confirm("저장하지 않은 방명록 변경은 사라져요. 불러올까요?")) {
    return;
  }
  syncMember(currentId)
    .then(function (fresh) {
      data[currentId].guestbook = fresh.guestbook;
      $("liveBanner").classList.add("hidden");
      renderComments();
    })
    .catch(function (err) {
      alert("불러오지 못했어요: " + err.message);
    });
});

// [수업적용] socket.io자료 emit: 저장 후 소통란에 새로고침 알림
// 저장이 끝나면 소통란 화면들에 "다시 불러와" 알림 (admin.js 에서 호출)
// (마스터는 여러 멤버를 한 번에 저장할 수 있어 3명 모두에게 알림)
function notifyGuestbook() {
  if (!adminSocket) return;
  ["1", "2", "3"].forEach(function (id) {
    adminSocket.emit("guestbook:changed", { member: id });
  });
}
