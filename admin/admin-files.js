// ===== [AI] 관리자: 파일 서버 + 후기 실시간 알림 =====
// - 사진·음악 업로드는 페이지 주인 계정만 (마스터 0000 은 불가)
// - 서버가 켜져 있으면 server/uploads 에 저장하고 base 에는 주소만 저장
// - 서버가 꺼져 있으면 사진만 예전처럼 작게 줄여 base 에 저장, 음악은 불가
// - socket.io: 새 후기 알림 받기 / 저장 후 소통란 화면에 갱신 알리기
// admin.js 다음에 불러오므로 data, currentId, isMaster, markDirty 등을 쓴다.

let adminSocket = null;
let joinedRoom = "";

// 업로드 공통 → Promise<{ url, kind }>
function adminUpload(file, photoSize) {
  if (isMaster) {
    return Promise.reject(
      new Error("파일 업로드는 페이지 주인 계정으로 로그인해야 해요.")
    );
  }
  return checkServer().then(function (on) {
    if (on) {
      // 서버에는 조금 더 큰 사진으로 (base 용량 걱정이 없으므로)
      return uploadFile(currentId, ownerPassword, file, photoSize * 2).then(
        function (f) {
          renderFiles();
          return f;
        }
      );
    }
    if (/^image\//.test(file.type)) {
      return resizeImageFile(file, photoSize).then(function (url) {
        return { url: url, kind: "image", local: true };
      });
    }
    throw new Error(
      "음악은 파일 서버를 켜고 " + MTM_SERVER + " 로 열었을 때 올릴 수 있어요."
    );
  });
}

// 이 주소를 지금 쓰고 있는 곳 (삭제할 때 같이 비우기 위해)
function usagesOf(url) {
  const m = data[currentId];
  const out = [];
  if (m.avatar === url) out.push({ obj: m, key: "avatar", label: "프로필" });
  ["food", "music", "hobby"].forEach(function (cat) {
    m.favorites[cat].forEach(function (f) {
      ["img", "audio"].forEach(function (key) {
        if (f[key] === url) out.push({ obj: f, key: key, label: f.title });
      });
    });
  });
  return out;
}

function sizeText(bytes) {
  return bytes > 1024 * 1024
    ? (bytes / 1024 / 1024).toFixed(1) + "MB"
    : Math.ceil(bytes / 1024) + "KB";
}

// [GET] 서버 파일 목록 그리기
function renderFiles() {
  joinAdminRoom();
  const note = $("fileNote");
  const ul = $("fileList");
  const canUse = !isMaster;
  $("fileInput").disabled = !canUse;
  $("fileUpload").disabled = !canUse;
  ul.innerHTML = "";
  if (!canUse) {
    note.textContent =
      "파일 업로드·삭제는 페이지 주인 계정(멤버 비밀번호)으로만 할 수 있어요.";
    return;
  }
  checkServer().then(function (on) {
    if (!on) {
      note.textContent = onServerPage()
        ? "⚠ 파일 서버가 꺼져 있어요. server 폴더에서 npm start 후 " +
          "새로고침하세요. (사진은 서버 없이도 작게 저장돼요)"
        : "⚠ 파일 기능은 서버를 켜고 " +
          MTM_SERVER +
          "/admin/hideonweb.html 로 열어야 써요. (사진은 지금도 작게 저장돼요)";
      $("fileUpload").disabled = true;
      return;
    }
    note.textContent =
      "🟢 파일 서버 연결됨 · 사진(jpg·png·gif·webp)·음악(mp3·m4a·wav·ogg), " +
      "10MB 이하. 올린 파일은 프로필·좋아하는 것에서 고를 수 있어요.";
    listFiles(currentId)
      .then(function (files) {
        ul.innerHTML = "";
        if (!files.length) {
          ul.innerHTML =
            '<li><span class="muted">올린 파일이 없어요.</span></li>';
        }
        files.forEach(function (f) {
          ul.appendChild(fileItem(f));
        });
      })
      .catch(function (err) {
        note.textContent = "목록을 받지 못했어요: " + err.message;
      });
  });
}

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
  preview.src = f.url;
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

  // [DELETE] 요청에 따라 비밀번호 검사 없이 삭제 (주인 화면에서만 보임)
  li.appendChild(
    smallBtn("삭제", "danger", function () {
      const msg = used.length
        ? "쓰고 있는 파일이에요. 삭제하면 그 자리에서도 빠져요. 삭제할까요?"
        : "이 파일을 서버에서 삭제할까요?";
      if (!confirm(msg)) return;
      deleteFile(currentId, f.name)
        .then(function () {
          // [DOM] removeChild + parentElement: 지운 파일 줄만 바로 빼기
          // (실시간 알림으로 목록이 먼저 다시 그려졌으면 이미 빠져 있음)
          if (li.parentElement) li.parentElement.removeChild(li);
          if (used.length) {
            used.forEach(function (u) {
              u.obj[u.key] = "";
            });
            markDirty(); // 주소를 비웠으니 저장 필요
            setStatus("파일을 지웠어요. 저장을 눌러 반영하세요.", "");
          }
          if (used.length) renderAll(); // 프로필·좋아하는 것 화면도 갱신
        })
        .catch(function (err) {
          alert("삭제하지 못했어요: " + err.message);
        });
    })
  );
  return li;
}

// 직접 올리기 (프로필·좋아하는 것에 쓰기 전에 미리 올려 둘 때)
$("fileUpload").addEventListener("click", function () {
  const file = $("fileInput").files[0];
  if (!file) return alert("파일을 골라 주세요.");
  const btn = this;
  btn.disabled = true;
  checkServer()
    .then(function (on) {
      if (!on) throw new Error("파일 서버가 꺼져 있어요.");
      return uploadFile(currentId, ownerPassword, file, 640);
    })
    .then(function () {
      $("fileInput").value = "";
      renderFiles();
    })
    .catch(function (err) {
      alert("올리지 못했어요: " + err.message);
    })
    .then(function () {
      btn.disabled = false;
    });
});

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
  connectSocket(room).then(function (s) {
    if (!s) return;
    adminSocket = s;
    if (joinedRoom !== room) s.emit("join", { room: joinedRoom });
    // 서버 emit("guestbook:pending") → 여기 on: 새 후기 도착 표시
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

// "불러오기": 서버(Firebase)에서 방명록만 새로 받아 작업본에 넣기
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

// 저장이 끝나면 소통란 화면들에 "다시 불러와" 알림 (admin.js 에서 호출)
// (마스터는 여러 멤버를 한 번에 저장할 수 있어 3명 모두에게 알림)
function notifyGuestbook() {
  if (!adminSocket) return;
  ["1", "2", "3"].forEach(function (id) {
    adminSocket.emit("guestbook:changed", { member: id });
  });
}
