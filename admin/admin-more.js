// ===== [AI] 관리자 확장 =====
// 기본 정보·사진 / 항목 추가·삭제 / 미래 연도별 문구 / 내보내기·가져오기
// admin.js 다음에 불러오므로 data, currentId, sanitize 등을 그대로 쓴다.

// [AI] 저장 실패(용량 초과 등)를 알려주는 저장 함수
// 사진(dataURL)이 많으면 localStorage 용량(약 5MB)을 넘을 수 있음
function safeSave() {
  try {
    saveData(data);
    return true;
  } catch (e) {
    alert("저장 공간이 부족합니다. 사진 크기를 줄이거나 몇 장 지우세요.");
    return false;
  }
}

// [AI] 사진 파일 → 작은 JPEG 문자열(dataURL)
// FileReader 로 읽고, canvas 로 줄여서 용량을 아낀다.
function readPhoto(file, maxSize, done) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    alert("이미지 파일만 올릴 수 있어요.");
    return;
  }
  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; // 투명 PNG 가 검게 되지 않도록
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = function () {
      alert("사진을 읽을 수 없어요. 다른 파일로 시도하세요.");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// [AI] 좋아하는 것 '이미지' 칸 아래에 올리기·미리보기·지우기 붙이기
// input: 경로 입력칸. 올린 사진은 input.dataset.photo 에 보관
function addPhotoTools(box, input) {
  const wrap = document.createElement("div");
  wrap.className = "photo-tools";
  const preview = document.createElement("img");
  preview.className = "photo-preview";
  preview.alt = "";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "pixel-btn danger";
  clear.textContent = "사진 지우기";

  function show(src) {
    preview.src = src || "";
    preview.style.display = src ? "block" : "none";
  }

  // 이미 올려둔 사진(dataURL)이면 경로 칸은 비워 두고 안내만 표시
  if (input.value.startsWith("data:")) {
    input.dataset.photo = input.value;
    input.value = "";
    input.placeholder = "(올린 사진 사용 중)";
  }
  show(input.dataset.photo || input.value);

  file.onchange = function () {
    readPhoto(file.files[0], 480, function (url) {
      input.dataset.photo = url;
      input.value = "";
      input.placeholder = "(올린 사진 사용 중)";
      show(url);
    });
  };
  // 경로를 직접 입력하면 올린 사진은 버림
  input.oninput = function () {
    delete input.dataset.photo;
    show(input.value);
  };
  clear.onclick = function () {
    delete input.dataset.photo;
    input.value = "";
    input.placeholder = "";
    file.value = "";
    show("");
  };
  wrap.appendChild(preview);
  wrap.appendChild(file);
  wrap.appendChild(clear);
  box.appendChild(wrap);
}

// ---------- 1. 기본 정보 + 대표 사진 ----------
const INFO_IDS = {
  infoName: ["name"],
  infoNick: ["nickname"],
  infoColor: ["color"],
  infoPhone: ["contact", "phone"],
  infoEmail: ["contact", "email"],
  infoGithub: ["contact", "github"],
  infoInsta: ["contact", "instagram"]
};
let pendingAvatar = null; // null: 변경 없음, "": 삭제, 문자열: 새 사진

// [AI] 경로 배열(예: ["contact","phone"])로 중첩 값 찾기
function getByPath(obj, path) {
  return path.reduce(function (o, k) {
    return o[k];
  }, obj);
}

// [AI] 기본 정보 칸 채우기 (GET)
function renderInfo() {
  const m = data[currentId];
  for (const id in INFO_IDS) {
    document.getElementById(id).value = getByPath(m, INFO_IDS[id]);
  }
  pendingAvatar = null;
  showAvatar(m.avatar);
}

function showAvatar(src) {
  const img = document.getElementById("avatarPreview");
  img.src = src || "";
  img.style.display = src ? "block" : "none";
}

document.getElementById("avatarFile").onchange = function () {
  readPhoto(this.files[0], 320, function (url) {
    pendingAvatar = url;
    showAvatar(url);
  });
};
document.getElementById("avatarClear").onclick = function () {
  pendingAvatar = "";
  document.getElementById("avatarFile").value = "";
  showAvatar("");
};

document.getElementById("infoSave").addEventListener("click", function () {
  const v = {};
  for (const id in INFO_IDS) {
    v[id] = sanitize(document.getElementById(id).value);
  }
  // [AI] 입력 검사 (정규식)
  if (!v.infoName || !v.infoNick) return alert("이름과 닉네임을 입력하세요.");
  if (!/^#[0-9a-fA-F]{6}$/.test(v.infoColor)) return alert("색 형식 오류");
  if (v.infoEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.infoEmail)) {
    return alert("이메일 형식이 올바르지 않습니다.");
  }
  // javascript: 같은 주소를 막기 위해 http(s) 만 허용
  for (const id of ["infoGithub", "infoInsta"]) {
    if (v[id] && !/^https?:\/\//.test(v[id])) {
      return alert("주소는 http:// 또는 https:// 로 시작해야 합니다.");
    }
  }
  const m = data[currentId];
  for (const id in INFO_IDS) {
    const path = INFO_IDS[id];
    const last = path[path.length - 1];
    getByPath(m, path.slice(0, -1))[last] = v[id];
  }
  if (pendingAvatar !== null) m.avatar = pendingAvatar;
  if (!safeSave()) return;
  renderAll();
  alert("저장되었습니다.");
});

// ---------- 2. 항목 추가 / 삭제 (스토리, 좋아하는 것, Deep) ----------
// 새 항목의 기본 모양. 모양을 한곳에 모아 두면 추가 코드가 짧아진다.
const NEW_ITEM = {
  story: { stage: "새 시기", year: "2026", title: "새 제목", desc: "" },
  food: { title: "새 항목", desc: "", img: "" },
  music: { title: "새 항목", desc: "", img: "" },
  hobby: { title: "새 항목", desc: "", img: "" },
  deep: { frontTitle: "앞면", frontText: "", backTitle: "뒷면", backText: "" }
};

// [AI] 명함(vision)은 1장뿐이라 추가/삭제 버튼을 숨김
function updateEditButtons() {
  const target = document.getElementById("editTarget").value;
  const isList = target !== "vision"; // 명함은 1장만
  document.getElementById("editAdd").style.display = isList ? "" : "none";
  document.getElementById("editDel").style.display = isList ? "" : "none";
}

document.getElementById("editTarget").addEventListener("change", function () {
  updateEditButtons();
});

document.getElementById("editAdd").addEventListener("click", function () {
  const target = document.getElementById("editTarget").value;
  const list = getEditList(target);
  if (list.length >= 12) return alert("항목은 최대 12개까지 둘 수 있어요.");
  list.push(Object.assign({}, NEW_ITEM[target])); // 복사본을 넣어야 함
  if (!safeSave()) return;
  renderEditIndex();
  document.getElementById("editIndex").value = list.length - 1;
  renderEditFields();
});

document.getElementById("editDel").addEventListener("click", function () {
  const target = document.getElementById("editTarget").value;
  const list = getEditList(target);
  const i = Number(document.getElementById("editIndex").value);
  // 화면이 빈 배열을 읽다가 깨지지 않도록 1개는 남긴다
  if (list.length <= 1) return alert("최소 1개는 남겨야 해요.");
  if (!confirm("선택한 항목을 삭제할까요?")) return;
  list.splice(i, 1);
  if (!safeSave()) return;
  renderEditIndex();
});

// ---------- 3. 미래 계획: 연도별 문구 ----------
// [AI] 연도별 문구 목록 (GET) + 삭제 (DELETE)
function renderMilestones() {
  const ms = data[currentId].futureVision.milestones;
  const ul = document.getElementById("msAdminList");
  ul.innerHTML = "";
  Object.keys(ms)
    .sort()
    .forEach(function (year) {
      const li = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = year + "년: " + ms[year];
      const del = document.createElement("button");
      del.className = "pixel-btn danger";
      del.textContent = "삭제";
      del.onclick = function () {
        if (Object.keys(ms).length <= 1) {
          return alert("최소 1개는 남겨야 해요.");
        }
        if (!confirm(year + "년 문구를 삭제할까요?")) return;
        delete ms[year];
        if (safeSave()) renderMilestones();
      };
      // 목록을 눌러 수정하기 쉽도록 입력칸에 값 채우기
      label.onclick = function () {
        document.getElementById("msYear").value = year;
        document.getElementById("msText").value = ms[year];
      };
      label.style.cursor = "pointer";
      li.appendChild(label);
      li.appendChild(del);
      ul.appendChild(li);
    });
}

document.getElementById("msAdd").addEventListener("click", function () {
  const year = Number(document.getElementById("msYear").value);
  const text = sanitize(document.getElementById("msText").value);
  if (!Number.isInteger(year) || year < 2026 || year > 2036) {
    return alert("연도는 2026~2036 사이로 입력하세요.");
  }
  if (!text) return alert("계획 내용을 입력하세요.");
  data[currentId].futureVision.milestones[year] = text;
  if (!safeSave()) return;
  document.getElementById("msText").value = "";
  renderMilestones();
});

// ---------- 4. 내보내기 / 가져오기 ----------
// 방명록·비밀번호·id 는 빼고 '내가 쓴 내용'만 파일로 만든다.
const SKIP_KEYS = ["id", "password", "guestbook"];

// [AI] 내보낼 내용만 고르기
function pickContent(m) {
  const out = {};
  for (const k in m) {
    if (!SKIP_KEYS.includes(k)) out[k] = m[k];
  }
  return out;
}

document.getElementById("exportBtn").addEventListener("click", function () {
  const text = JSON.stringify(pickContent(data[currentId]), null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "member-" + currentId + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
});

// 가져온 값 안의 모든 문자열에서 태그를 지움 (재귀)
function cleanDeep(v) {
  if (typeof v === "string")
    return v.startsWith("data:image/") ? v : sanitize(v);
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (v && typeof v === "object") {
    const o = {};
    for (const k in v) o[k] = cleanDeep(v[k]);
    return o;
  }
  return v;
}

// 화면이 기대하는 모양인지 검사
function validContent(c) {
  const f = c && c.favorites;
  const lists = [c && c.story, c && c.deep];
  if (f) lists.push(f.food, f.music, f.hobby);
  return (
    f &&
    c.contact &&
    c.futureVision &&
    c.futureVision.milestones &&
    c.futureVision.businessCard &&
    Array.isArray(c.goals) &&
    lists.every(function (l) {
      return Array.isArray(l) && l.length > 0;
    })
  );
}

document.getElementById("importFile").onchange = function () {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function () {
    let c;
    try {
      c = JSON.parse(reader.result);
    } catch (e) {
      return alert("JSON 파일이 아닙니다.");
    }
    if (!validContent(c)) return alert("형식이 맞지 않는 파일입니다.");
    if (!confirm("현재 멤버의 내용을 이 파일로 바꿀까요?")) return;
    const m = data[currentId];
    c = cleanDeep(c);
    for (const k in c) {
      if (!SKIP_KEYS.includes(k)) m[k] = c[k];
    }
    if (safeSave()) {
      renderAll();
      alert("가져왔습니다.");
    }
  };
  reader.readAsText(file);
  this.value = ""; // 같은 파일을 다시 골라도 동작하도록
};

// ---------- 5. Reset 실수 방지 (경고 → 재확인 → 비밀번호) ----------
// [AI] confirm/prompt 대신 직접 만든 창을 쓰는 이유:
// prompt 는 비밀번호가 화면에 그대로 보이고, 경고 문구를 꾸밀 수 없음
const resetModal = document.getElementById("resetModal");
const resetStep1 = document.getElementById("resetStep1");
const resetStep2 = document.getElementById("resetStep2");
const resetPw = document.getElementById("resetPw");
const resetWarn = document.getElementById("resetWarn");
let resetFail = 0; // 초기화 창에서 틀린 횟수

function openResetModal() {
  resetStep1.classList.remove("hidden");
  resetStep2.classList.add("hidden");
  resetPw.value = "";
  resetWarn.textContent = "";
  resetModal.classList.remove("hidden");
  document.getElementById("resetCancel1").focus(); // 기본 선택은 '취소'
}

function closeResetModal() {
  resetModal.classList.add("hidden");
  resetPw.value = "";
}

// 로그인할 때 쓴 비밀번호와 같은지 확인
// 마스터로 들어왔으면 마스터 비밀번호, 아니면 그 멤버 비밀번호
function isLoginPassword(pw) {
  if (isMaster) return pw === MASTER_PASSWORD;
  return pw === data[currentId].password;
}

document.getElementById("resetCancel1").onclick = closeResetModal;
document.getElementById("resetCancel2").onclick = closeResetModal;

// 1단계 → 2단계
document.getElementById("resetNext").onclick = function () {
  resetStep1.classList.add("hidden");
  resetStep2.classList.remove("hidden");
  resetPw.focus();
};

// [이벤트] onsubmit + preventDefault: Enter 로도 실행
resetStep2.onsubmit = function (e) {
  e.preventDefault();
  if (!isLoginPassword(resetPw.value)) {
    resetFail++;
    resetPw.value = "";
    // 3번 틀리면 창을 닫아 무작정 시도하는 것을 막음
    if (resetFail >= 3) {
      resetFail = 0;
      closeResetModal();
      alert("비밀번호를 3번 틀려 초기화를 취소했습니다.");
      return;
    }
    resetWarn.textContent = "비밀번호가 틀렸습니다. (" + resetFail + "/3)";
    return;
  }
  resetFail = 0;
  data = resetData();
  closeResetModal();
  renderAll();
  alert("초기화되었습니다.");
};

// [이벤트] Esc 키 또는 바깥 어두운 영역 클릭 → 취소
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !resetModal.classList.contains("hidden")) {
    closeResetModal();
  }
});
resetModal.addEventListener("click", function (e) {
  if (e.target === resetModal) closeResetModal(); // 안쪽 상자 클릭은 무시
});

// ---------- renderAll 에서 호출 ----------
// [AI] 멤버를 바꾸거나 저장할 때마다 다시 그리기
function renderMore() {
  renderInfo();
  renderMilestones();
  updateEditButtons();
}
