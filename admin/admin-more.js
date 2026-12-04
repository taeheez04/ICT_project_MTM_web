// ===== 관리자 확장 =====
// admin.js 와 나눠 둔 관리자 추가 기능
// - 로그인 3회 실패 잠금
// - 기본 정보(이름·연락처) 수정
// - 미래 편지 수정
// - 방명록 답글 개별 삭제
// - 전체 초기화 실수 방지(마스터 전용, 경고 → 비밀번호), 백업 내보내기·가져오기
// admin.js 다음에 불러오므로 data, currentId, markDirty 등을 그대로 쓴다.
// admin.js 와 같은 방식: 고치면 작업본만 바뀌고 "저장"을 눌러야 반영된다.

// 13-3 BOM setTimeout: 3회 실패 시 30초 잠금
// ---------- 1. 로그인 잠금 ----------
// [BOM] setTimeout: 30초 뒤 다시 입력 가능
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

// 기본문법 배열 reduce: 경로로 중첩 객체 찾기
// 경로 배열로 중첩된 객체 찾기: ["contact", "phone"] → m.contact
function parentOf(obj, path) {
  return path.slice(0, -1).reduce(function (o, k) {
    return o[k];
  }, obj);
}

// 13-1 createElement/appendChild: 기본 정보 입력칸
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
// 13-1 createElement/innerHTML: 편지 입력칸
function renderLetterEdit() {
  const fv = data[currentId].futureVision;

  // 편지는 따로 떨어진 칸에 (미래 페이지와 같은 구성)
  const letter = document.createElement("div");
  letter.className = "edit-item";
  letter.appendChild(areaInput(fv, "letterToSelf", "미래의 나에게 편지", "wide"));
  $("letterEdit").innerHTML = "";
  $("letterEdit").appendChild(letter);
}

// 13-1 createElement + 13-2 onclick: 답글 목록과 삭제
// ---------- 4. 방명록 답글 개별 삭제 ----------
// admin.js 의 renderComments 에서 글마다 호출
function replyList(c) {
  const box = document.createElement("div");
  box.className = "reply-admin";
  c.replies.forEach(function (r, i) {
    const row = document.createElement("div");
    row.textContent = "↳ " + r.author + ": " + r.content + " ";
    row.appendChild(
      smallBtn("답글 삭제", "danger", function () {
        if (!confirm("이 답글을 삭제할까요?")) return;
        c.replies.splice(i, 1);
        markDirty();
        renderComments();
      })
    );
    box.appendChild(row);
  });
  return box;
}

// [수업확장] 기본문법 조건문 + 정규식(수업 외): 이메일·링크 검사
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

// [수업외] Set 자료구조(수업 외): 이미 본 글 기억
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

// [수업외] fetch·Promise(수업 외): 서버의 새 글만 합치기
// → Promise<합친 새 글 수>
function mergeNewPosts() {
  return Promise.resolve(window.mtmSyncReady)
    .then(function () {
      return fetch(REMOTE_BASE, { cache: "no-store" });
    })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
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
        data[id].guestbook = data[id].guestbook.concat(fresh);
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
// 방명록·비밀번호·id 는 빼고 '내가 쓴 내용'만 파일로 만든다.
const SKIP_KEYS = ["id", "password", "guestbook"];

// [수업외] Blob 다운로드(수업 외): 내 내용 백업 파일 저장
$("exportBtn").addEventListener("click", function () {
  const out = {};
  const m = data[currentId];
  for (const k in m) if (!SKIP_KEYS.includes(k)) out[k] = m[k];
  const blob = new Blob([JSON.stringify(out, null, 2)], {
    type: "application/json"
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "member-" + currentId + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
});

// 기본문법 재귀·for...in: 가져온 값 정리
// 가져온 값 안의 모든 문자열 정리 (재귀). 업로드 사진은 그대로
function cleanDeep(v) {
  if (typeof v === "string") return safeImageSrc(v) ? v : sanitize(v);
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (v && typeof v === "object") {
    const o = {};
    for (const k in v) o[k] = cleanDeep(v[k]);
    return o;
  }
  return v;
}

// [수업외] FileReader(수업 외): 백업 파일 읽어오기
$("importFile").onchange = function () {
  const file = this.files[0];
  this.value = ""; // 같은 파일을 다시 골라도 동작하도록
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function () {
    let c;
    try {
      c = JSON.parse(reader.result);
    } catch (e) {
      return alert("JSON 파일이 아니에요.");
    }
    if (!c || typeof c !== "object" || !c.name || !c.futureVision) {
      return alert("형식이 맞지 않는 파일이에요.");
    }
    if (!confirm("현재 멤버의 내용을 이 파일로 바꿀까요?")) return;
    c = cleanDeep(c);
    for (const k of SKIP_KEYS) delete c[k];
    // data.js 의 normalizeMember 로 빠진 항목을 기본값으로 채움
    const m = data[currentId];
    data[currentId] = normalizeMember(Object.assign({}, m, c), currentId);
    markDirty();
    renderAll();
    alert("가져왔어요. 저장을 눌러야 반영돼요.");
  };
  reader.readAsText(file);
};

// ---------- 7. 전체 초기화 실수 방지 (경고 → 재확인 → 비밀번호) ----------
// confirm/prompt 대신 직접 만든 창을 쓰는 이유:
// prompt 는 비밀번호가 화면에 그대로 보이고, 경고 문구를 꾸밀 수 없음
let resetFail = 0;

// [수업확장] 13-1 value/textContent + classList(수업 외): 초기화 창
function openResetModal() {
  // 버튼을 숨겨도 개발자 도구로 누를 수 있으니 한 번 더 확인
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

// 전체 초기화는 3명 전원 데이터를 지우므로 마스터 비밀번호만 인정
function isLoginPassword(pw) {
  return isMaster && pw === MASTER_PASSWORD;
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
// [이벤트] onsubmit + preventDefault: Enter 로도 실행
$("resetStep2").onsubmit = function (e) {
  e.preventDefault();
  if (!isLoginPassword($("resetPw").value)) {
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
  closeResetModal();
  markDirty();
  renderAll();
  setStatus("초기값으로 되돌렸어요. 저장을 눌러야 반영돼요.", "err");
};

// 13-2 keydown + e.key: Esc 로 창 닫기
// Esc 키 또는 바깥 어두운 영역 클릭 → 취소
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !$("resetModal").classList.contains("hidden")) {
    closeResetModal();
  }
});
// 13-2 click + e.target: 바깥 클릭하면 취소
$("resetModal").addEventListener("click", function (e) {
  if (e.target === this) closeResetModal(); // 안쪽 상자 클릭은 무시
});

// [수업확장] 함수 호출 + classList.toggle(수업 외): 초기화 버튼 표시
// ---------- admin.js 의 renderAll 에서 호출 ----------
function renderMore() {
  renderInfo();
  renderLetterEdit();
  // 전체 초기화 버튼은 마스터(0000)로 로그인했을 때만 보임
  $("resetBtn").classList.toggle("hidden", !isMaster);
  $("serverBackupSec").classList.toggle("hidden", !isMaster);
}

// ---------- 서버 백업·복구 (마스터 전용, 서버 API 사용) ----------
// 백업: data/content.json + uploads/ 를 담은 zip 을 내려받음
$("srvBackupBtn").addEventListener("click", function () {
  const msg = $("srvBackupMsg");
  msg.textContent = "백업 만드는 중…";
  fetch("/api/backup", { headers: { "x-master-password": MASTER_PASSWORD } })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.blob();
    })
    .then(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mtm-backup-" + new Date().toISOString().slice(0, 10) + ".zip";
      a.click();
      URL.revokeObjectURL(a.href);
      msg.textContent = "백업을 내려받았어요. (content.json + uploads)";
    })
    .catch(function (e) {
      msg.textContent = "백업 실패: " + e.message;
    });
});

// 복구: zip 안에 content.json 과 uploads 파일이 모두 있어야 서버가 받아 줌
$("srvRestoreFile").onchange = function () {
  const f = this.files[0];
  this.value = "";
  if (!f) return;
  if (!confirm("서버의 현재 내용과 사진·음악이 백업으로 바뀝니다. 계속할까요?")) return;
  const msg = $("srvBackupMsg");
  msg.textContent = "복구 중…";
  fetch("/api/restore", {
    method: "POST",
    headers: { "x-master-password": MASTER_PASSWORD, "Content-Type": "application/zip" },
    body: f
  })
    .then(function (res) {
      return res.json().then(function (b) {
        if (!res.ok) throw new Error(b.error || "HTTP " + res.status);
        return b;
      });
    })
    .then(function (b) {
      msg.textContent = "복구 완료 (파일 " + b.files + "개). 화면을 새로고침해요.";
      setTimeout(function () {
        location.reload();
      }, 1200);
    })
    .catch(function (e) {
      msg.textContent = "복구 실패: " + e.message;
    });
};
