// ===== 관리자 확장: 로그인 잠금, 기본 정보·미래 편지, 답글 삭제, 백업, 전체 초기화 =====
// admin.js 다음에 불러오며, 고친 내용은 admin.js 처럼 "저장"을 눌러야 반영된다.

// 13-3 BOM setTimeout: 3회 실패 시 30초 잠금
// ---------- 1. 로그인 잠금 ----------
function lockLogin() {
  const input = $("pwInput");
  const btn = $("loginForm").querySelector("button");
  input.disabled = true;
  btn.disabled = true;
  $("loginWarn").textContent = "3번 틀려서 30초 동안 잠겨요.";
  setTimeout(function () {
    failCount = 0;
    input.disabled = false;
    btn.disabled = false;
    $("loginWarn").textContent = "";
    input.focus();
  }, 30000);
}

// ---------- 2. 기본 정보 ----------
// [저장 위치(경로 배열), 안내 문구]
const INFO_FIELDS = [
  [["name"], "이름"],
  [["contact", "phone"], "전화번호"],
  [["contact", "email"], "이메일"],
  [["contact", "github"], "GitHub 주소 (https://...)"],
  [["contact", "instagram"], "Instagram 주소 (https://...)"]
];

// 경로 배열로 중첩된 객체 찾기: ["contact", "phone"] → m.contact
function parentOf(obj, path) {
  return path.slice(0, -1).reduce(function (o, k) {
    return o[k];
  }, obj);
}

function renderInfo() {
  const m = data[currentId];
  const box = $("infoEdit");
  box.innerHTML = "";
  INFO_FIELDS.forEach(function (f) {
    // admin.js 의 textInput: 입력할 때마다 작업본에 넣고 markDirty
    const key = f[0][f[0].length - 1];
    const input = textInput(parentOf(m, f[0]), key, f[1]);
    const label = document.createElement("label");
    label.className = "field";
    label.textContent = f[1];
    label.appendChild(input);
    box.appendChild(label);
  });
}

// ---------- 3. 미래 편지 ----------
function renderLetterEdit() {
  const fv = data[currentId].futureVision;

  // 편지는 한 칸으로 따로 그림
  const letter = document.createElement("div");
  letter.className = "edit-item";
  letter.appendChild(areaInput(fv, "letterToSelf", "미래의 나에게 편지", "wide"));
  $("letterEdit").innerHTML = "";
  $("letterEdit").appendChild(letter);
}

// ---------- 4. 방명록 답글 개별 삭제 ----------
// admin.js 의 renderComments 에서 글마다 호출
function replyList(c) {
  const box = document.createElement("div");
  box.className = "reply-admin";
  c.replies.forEach(function (r) {
    const row = document.createElement("div");
    row.textContent = "↳ " + r.author + ": " + r.content + " ";
    row.appendChild(
      removeBtn(c.replies, r, renderComments, "이 답글을 삭제할까요?", "답글 삭제")
    );
    box.appendChild(row);
  });
  return box;
}

// ---------- 5. 저장 전 입력 검사 (admin.js 저장 버튼에서 호출) ----------
// 문제가 있으면 안내 문구, 없으면 빈 문자열
function validateMore(m) {
  m.name = sanitize(m.name);
  if (!m.name) return "이름을 입력해 주세요.";
  if (m.name.length > 30) return "이름은 30자 이하로 입력해 주세요.";
  const c = m.contact;
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) {
    return "이메일 형식이 올바르지 않아요.";
  }
  // javascript: 같은 주소를 막기 위해 http(s) 만 허용
  for (const k of ["github", "instagram"]) {
    if (c[k] && !/^https?:\/\//.test(c[k])) {
      return "링크는 http:// 또는 https:// 로 시작해야 해요.";
    }
  }
  return "";
}

// ---------- 방명록: 저장할 때 새 글 지키기 ----------
// 저장은 멤버 데이터를 통째로 덮어쓰므로, 관리자 화면을 연 뒤 방문자가 쓴 글은
// 서버에서 받아 작업본에 합친 다음 저장한다.
const seenPosts = new Set(); // 작업본에 있던 글 (지운 글은 되살리지 않음)

function rememberPosts() {
  ["1", "2", "3"].forEach(function (id) {
    data[id].guestbook.forEach(function (c) {
      seenPosts.add(id + ":" + c.id);
    });
  });
}

// → Promise<합친 새 글 수>
function mergeNewPosts() {
  return Promise.resolve(window.mtmSyncReady)
    .then(function () {
      return fetch(REMOTE_BASE, { cache: "no-store" });
    })
    .then(readJSON)
    .then(function (remote) {
      let count = 0;
      ["1", "2", "3"].forEach(function (id) {
        // 고치지 않은 멤버는 서버로 보내지 않으니 그대로 둠
        if (stableStringify(data[id]) === syncedSnapshot[id]) return;
        if (!remote || !remote[id]) return;
        const have = new Set(
          data[id].guestbook.map(function (c) {
            return c.id;
          })
        );
        const fresh = normalizeMember(remote[id], id).guestbook.filter(
          function (c) {
            return !have.has(c.id) && !seenPosts.has(id + ":" + c.id);
          }
        );
        data[id].guestbook.push(...fresh); // 배열은 그대로 (화면의 삭제 버튼이 들고 있음)
        count += fresh.length;
      });
      if (count) {
        renderComments();
        $("liveBanner").classList.add("hidden");
      }
      return count;
    });
}

// ---------- 6. 백업 내보내기 / 가져오기 ----------
// 마스터(0000) 전용: 3명 전체를 zip 1개로 (비밀번호 제외). 가져오기는 저장할 때 반영.

function backupMsg(text) {
  $("srvBackupMsg").textContent = text;
}

// fetch + Blob 다운로드(수업 외): 서버가 만든 백업 zip 저장
function downloadBackup() {
  backupMsg("백업 만드는 중…");
  const name = "mtm-all-" + nowString().slice(0, 10) + ".zip";
  fetch("/api/backup", { headers: { "x-password": ownerPassword } })
    .then(function (res) {
      return res.ok ? res.blob() : readJSON(res); // 실패면 readJSON 이 오류를 냄
    })
    .then(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
      backupMsg("내려받았어요: " + name + " (data/content.json + uploads/)");
    })
    .catch(function (e) {
      backupMsg("백업 실패: " + e.message + " (서버가 켜져 있어야 해요)");
    });
}

let pendingRestore = null; // 골라 둔 백업 파일, 저장할 때 적용

function chooseBackup(file) {
  if (!file) return;
  if (!confirm("저장하면 3명 전체의 내용과 사진·음악이 이 백업으로 바뀝니다. 계속할까요?")) return;
  pendingRestore = file;
  markDirty();
  backupMsg("골라 둔 백업: " + file.name + " (저장을 눌러야 반영돼요)");
}

// 저장할 때 zip 을 서버로 보내 복구: content.json 과 uploads 파일이 모두 있어야 서버가 받아 줌
function applyRestore() {
  if (!pendingRestore) return;
  const file = pendingRestore;
  pendingRestore = null;
  backupMsg("가져오는 중…");
  return fetch("/api/restore", {
    method: "POST",
    headers: { "x-password": ownerPassword, "Content-Type": "application/zip" },
    body: file
  })
    .then(readJSON)
    .then(function (b) {
      backupMsg("가져왔어요 (파일 " + b.files + "개). 화면을 새로고침해요.");
      setTimeout(function () {
        location.reload();
      }, 1200);
    })
    .catch(function (e) {
      backupMsg("가져오기 실패: " + e.message);
      throw e;
    });
}

$("exportAllBtn").addEventListener("click", downloadBackup);
$("importAllFile").onchange = function () {
  const f = this.files[0];
  this.value = ""; // 같은 파일을 다시 골라도 동작하도록
  chooseBackup(f);
};

// ---------- 7. 전체 초기화 실수 방지 (경고 → 재확인 → 비밀번호) ----------
let resetFail = 0;
let wipeFiles = false; // 초기화한 뒤 아직 저장 전

// 초기화를 저장한 다음: 새 내용이 쓰지 않는 서버 사진·음악을 모두 삭제
function wipeResetFiles() {
  if (!wipeFiles) return;
  const used = JSON.stringify(data);
  return Promise.all(
    ["1", "2", "3"].map(function (id) {
      return listFiles(id).then(function (files) {
        return Promise.all(
          files
            .filter(function (f) {
              return !used.includes(f.name);
            })
            .map(function (f) {
              return deleteFile(id, f.name);
            })
        );
      });
    })
  ).then(function () {
    wipeFiles = false;
  });
}

function openResetModal() {
  // 버튼이 숨겨져 있어도 함수는 불릴 수 있으니 여기서 한 번 더 확인
  if (!isMaster) return alert("초기화는 마스터 계정에서만 할 수 있어요.");
  $("resetStep1").classList.remove("hidden");
  $("resetStep2").classList.add("hidden");
  $("resetPw").value = "";
  $("resetWarn").textContent = "";
  $("resetModal").classList.remove("hidden");
  $("resetCancel1").focus(); // 기본 선택은 '취소'
}

function closeResetModal() {
  $("resetModal").classList.add("hidden");
  $("resetPw").value = "";
}

// 13-2 onclick 프로퍼티: 취소 버튼 연결
$("resetCancel1").onclick = closeResetModal;
$("resetCancel2").onclick = closeResetModal;
$("resetNext").onclick = function () {
  $("resetStep1").classList.add("hidden");
  $("resetStep2").classList.remove("hidden");
  $("resetPw").focus();
};

// 13-2 onsubmit + preventDefault: 초기화 비밀번호 확인
$("resetStep2").onsubmit = function (e) {
  e.preventDefault();
  // 3명 전원 데이터를 지우므로 마스터 비밀번호만 인정
  if (!isMaster || $("resetPw").value !== MASTER_PASSWORD) {
    resetFail++;
    $("resetPw").value = "";
    if (resetFail >= 3) {
      resetFail = 0;
      closeResetModal();
      return alert("비밀번호를 3번 틀려 초기화를 취소했어요.");
    }
    $("resetWarn").textContent = "비밀번호가 틀렸어요. (" + resetFail + "/3)";
    return;
  }
  resetFail = 0;
  rememberPosts(); // 지금 있는 글은 초기화 대상
  data = resetData();
  wipeFiles = true;
  pendingRestore = null; // 초기화하면 골라 둔 백업은 취소
  closeResetModal();
  markDirty();
  renderAll();
  setStatus("초기값으로 되돌렸어요. 저장을 눌러야 반영돼요.", "err");
};

// 13-2 keydown·click: Esc 또는 바깥 클릭 → 취소
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !$("resetModal").classList.contains("hidden")) {
    closeResetModal();
  }
});
$("resetModal").addEventListener("click", function (e) {
  if (e.target === this) closeResetModal(); // 안쪽 상자 클릭은 무시
});

// ---------- admin.js 의 renderAll 에서 호출 ----------
function renderMore() {
  renderInfo();
  renderLetterEdit();
  // 전체 초기화 버튼은 마스터(0000)로 로그인했을 때만 보임
  $("resetBtn").classList.toggle("hidden", !isMaster);
  $("backupSec").classList.toggle("hidden", !isMaster); // 백업도 마스터만
}

