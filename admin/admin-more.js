// ===== [AI] 관리자 확장 =====
// main 브랜치의 관리자(admin.js)에 없는 기능만 모아 둔 파일
// - 로그인 3회 실패 잠금
// - 기본 정보(이름·닉네임·연락처) 수정
// - 미래 계획(연도별 문구 · 10년 후 명함 · 편지) 수정
// - 방명록 답글 개별 삭제
// - Reset 실수 방지(마스터 전용, 경고 → 비밀번호), 백업 내보내기·가져오기
// admin.js 다음에 불러오므로 data, currentId, markDirty 등을 그대로 쓴다.
// admin.js 와 같은 방식: 고치면 작업본만 바뀌고 "저장"을 눌러야 반영된다.

// ---------- 1. 로그인 잠금 ----------
// [BOM] setTimeout: 30초 뒤 다시 입력 가능
function lockLogin() {
  const input = $("pwInput");
  const btn = $("loginForm").querySelector("button");
  input.disabled = true;
  btn.disabled = true;
  $("loginWarn").textContent = "3번 틀려 30초 동안 잠깁니다.";
  setTimeout(function () {
    failCount = 0;
    input.disabled = false;
    btn.disabled = false;
    $("loginWarn").textContent = "";
    input.focus();
  }, 30000);
}

// ---------- 2. 기본 정보 ----------
// [입력칸 id, 저장 위치(경로 배열), 안내 문구]
const INFO_FIELDS = [
  ["infoName", ["name"], "이름"],
  ["infoNick", ["nickname"], "닉네임 (예: Player 1)"],
  ["infoPhone", ["contact", "phone"], "전화번호"],
  ["infoEmail", ["contact", "email"], "이메일"],
  ["infoGithub", ["contact", "github"], "GitHub 주소 (https://...)"],
  ["infoInsta", ["contact", "instagram"], "Instagram 주소 (https://...)"]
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
    const key = f[1][f[1].length - 1];
    const input = textInput(parentOf(m, f[1]), key, f[2]);
    input.id = f[0];
    const label = document.createElement("label");
    label.className = "field";
    label.textContent = f[2];
    label.appendChild(input);
    box.appendChild(label);
  });
}

// ---------- 3. 미래 계획 ----------
const CARD_FIELDS = [
  ["job", "10년 후 직업"],
  ["location", "사는 곳"],
  ["routine", "하루 일과"]
];

function renderVision() {
  const fv = data[currentId].futureVision;
  const box = $("visionEdit");
  box.innerHTML = "";

  // 명함 + 편지
  const card = document.createElement("div");
  card.className = "edit-item";
  CARD_FIELDS.forEach(function (f) {
    card.appendChild(textInput(fv.businessCard, f[0], f[1]));
  });
  card.appendChild(
    areaInput(fv.businessCard, "letterToSelf", "미래의 나에게 편지", "wide")
  );
  box.appendChild(card);

  // 연도별 문구 (슬라이더 2026~2036)
  const ms = fv.milestones;
  const list = document.createElement("div");
  list.className = "edit-list";
  Object.keys(ms)
    .sort()
    .forEach(function (year) {
      const item = document.createElement("div");
      item.className = "edit-item";
      const y = document.createElement("span");
      y.className = "ms-year";
      y.textContent = year + "년";
      item.appendChild(y);
      item.appendChild(textInput(ms, year, "그 해의 계획"));
      const act = document.createElement("div");
      act.className = "item-actions";
      act.appendChild(
        smallBtn("삭제", "danger", function () {
          if (Object.keys(ms).length <= 1) {
            return alert("연도 문구는 최소 1개 남겨야 해요.");
          }
          delete ms[year];
          markDirty();
          renderVision();
        })
      );
      item.appendChild(act);
      list.appendChild(item);
    });
  box.appendChild(list);
}

// 연도 추가 (같은 연도면 덮어쓰기)
$("msAdd").addEventListener("click", function () {
  const year = Number($("msYear").value);
  const text = sanitize($("msText").value);
  if (!Number.isInteger(year) || year < 2026 || year > 2036) {
    return alert("연도는 2026~2036 사이로 입력하세요.");
  }
  if (!text) return alert("계획 내용을 입력하세요.");
  data[currentId].futureVision.milestones[year] = text;
  $("msYear").value = "";
  $("msText").value = "";
  markDirty();
  renderVision();
});

// ---------- 4. 방명록 답글 개별 삭제 ----------
// admin.js 의 renderComments 에서 댓글마다 호출
function replyList(c) {
  const box = document.createElement("div");
  box.className = "reply-admin";
  c.replies.forEach(function (r, i) {
    const row = document.createElement("div");
    row.textContent = "↳ " + r.author + ": " + r.content + " ";
    row.appendChild(
      smallBtn("x", "danger", function () {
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

// ---------- 5. 저장 전 입력 검사 (admin.js 저장 버튼에서 호출) ----------
// 문제가 있으면 안내 문구, 없으면 빈 문자열
function validateMore() {
  const m = data[currentId];
  m.name = sanitize(m.name);
  m.nickname = sanitize(m.nickname);
  if (!m.name || !m.nickname) return "이름과 닉네임을 입력하세요.";
  if (m.name.length > 30) return "이름은 30자 이하로 입력하세요.";
  const c = m.contact;
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) {
    return "이메일 형식이 올바르지 않습니다.";
  }
  // javascript: 같은 주소를 막기 위해 http(s) 만 허용
  for (const k of ["github", "instagram"]) {
    if (c[k] && !/^https?:\/\//.test(c[k])) {
      return "링크는 http:// 또는 https:// 로 시작해야 합니다.";
    }
  }
  return "";
}

// ---------- 6. 백업 내보내기 / 가져오기 ----------
// 방명록·비밀번호·id 는 빼고 '내가 쓴 내용'만 파일로 만든다.
const SKIP_KEYS = ["id", "password", "guestbook"];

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
      return alert("JSON 파일이 아닙니다.");
    }
    if (!c || typeof c !== "object" || !c.name || !c.futureVision) {
      return alert("형식이 맞지 않는 파일입니다.");
    }
    if (!confirm("현재 멤버의 내용을 이 파일로 바꿀까요?")) return;
    c = cleanDeep(c);
    for (const k of SKIP_KEYS) delete c[k];
    // data.js 의 normalizeMember 로 빠진 항목을 기본값으로 채움
    const m = data[currentId];
    data[currentId] = normalizeMember(Object.assign({}, m, c), currentId);
    markDirty();
    renderAll();
    alert("가져왔습니다. 저장을 눌러야 반영돼요.");
  };
  reader.readAsText(file);
};

// ---------- 7. Reset 실수 방지 (경고 → 재확인 → 비밀번호) ----------
// confirm/prompt 대신 직접 만든 창을 쓰는 이유:
// prompt 는 비밀번호가 화면에 그대로 보이고, 경고 문구를 꾸밀 수 없음
let resetFail = 0;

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

// [AI] Reset 은 3명 전원 데이터를 지우므로 마스터 비밀번호만 인정
function isLoginPassword(pw) {
  return isMaster && pw === MASTER_PASSWORD;
}

$("resetCancel1").onclick = closeResetModal;
$("resetCancel2").onclick = closeResetModal;
$("resetNext").onclick = function () {
  $("resetStep1").classList.add("hidden");
  $("resetStep2").classList.remove("hidden");
  $("resetPw").focus();
};

// [이벤트] onsubmit + preventDefault: Enter 로도 실행
$("resetStep2").onsubmit = function (e) {
  e.preventDefault();
  if (!isLoginPassword($("resetPw").value)) {
    resetFail++;
    $("resetPw").value = "";
    if (resetFail >= 3) {
      resetFail = 0;
      closeResetModal();
      return alert("비밀번호를 3번 틀려 초기화를 취소했습니다.");
    }
    $("resetWarn").textContent = "비밀번호가 틀렸습니다. (" + resetFail + "/3)";
    return;
  }
  resetFail = 0;
  data = resetData();
  closeResetModal();
  markDirty();
  renderAll();
  setStatus("초기값으로 되돌렸어요. 저장을 눌러야 반영돼요.", "err");
};

// Esc 키 또는 바깥 어두운 영역 클릭 → 취소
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
  renderVision();
  // [AI] Reset 버튼은 마스터(0000)로 로그인했을 때만 보임
  $("resetBtn").classList.toggle("hidden", !isMaster);
}
