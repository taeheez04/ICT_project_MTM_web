// ===== 숨은 관리자 페이지: 인증 + Sanitize + 편집 + 저장 =====
// data 는 "작업본"입니다. 저장 버튼을 눌러야 localStorage 와 공유 서버에 반영됩니다.
let data = loadData();
let currentId = getMemberId();
let isMaster = false;
let panelOpen = false;
let dirty = false;
let newGoalDate = "";
let failCount = 0; // 로그인 실패 횟수
let ownerPassword = ""; // 파일 업로드용 (페이지 주인 또는 마스터 비밀번호)

// 로그인 후에는 서버 변경으로 화면이 새로고침되어 작업 중인 내용이 사라지지 않도록 막음
window.mtmCanReload = function () {
  return !panelOpen;
};

// 13-1 getElementById 를 줄인 $ 함수
const $ = function (id) {
  return document.getElementById(id);
};

$("loginTarget").textContent =
  "대상: " + data[currentId].name + " (멤버 또는 마스터 비밀번호)";

// 입력값 앞뒤 공백 정리 (화면에 낼 때는 escapeHTML·textContent 로 XSS 방지)
function sanitize(str) {
  return String(str).trim();
}

// 13-1 getElementById + classList(수업 외): 저장 안 됨 표시
function markDirty() {
  dirty = true;
  $("saveBtn").classList.add("dirty");
  setStatus("저장하지 않은 변경사항이 있어요.", "");
}
// 13-1 textContent/className: 상태 문구와 색 바꾸기
function setStatus(text, kind) {
  const el = $("saveStatus");
  el.textContent = text;
  el.className = "save-status" + (kind ? " " + kind : "");
}

// 13-2 onsubmit + preventDefault: 관리자 비밀번호 확인
$("loginForm").onsubmit = function (e) {
  e.preventDefault();
  const pw = $("pwInput").value;
  if (pw === MASTER_PASSWORD) {
    isMaster = true;
  } else if (pw !== data[currentId].password) {
    failCount++; // 실패 횟수 세기 → 3번이면 잠금 (admin-more.js)
    $("pwInput").value = "";
    if (failCount >= 3) return lockLogin();
    $("loginWarn").textContent = "비밀번호가 틀렸어요. (" + failCount + "/3)";
    return;
  }
  failCount = 0;
  // 파일 업로드 때 서버가 다시 확인할 비밀번호 (주인 또는 마스터)
  ownerPassword = pw;
  $("loginWrap").classList.add("hidden");
  $("panel").classList.remove("hidden");
  panelOpen = true;
  $("modeNote").textContent = "저장하면 모든 방문자에게 반영돼요.";
  // 마스터(0000)만 대시보드 링크를 봄. 대시보드 페이지는 이 표시를 확인
  // (sessionStorage: 이 탭을 닫으면 사라짐, 비밀번호는 저장하지 않음)
  $("dashLink").classList.toggle("hidden", !isMaster);
  try {
    if (isMaster) sessionStorage.setItem("mtmMaster", "1");
    else sessionStorage.removeItem("mtmMaster");
  } catch (err) {}
  setupMemberSelect();
  renderAll();
};

// 13-1 createElement(option) + 13-2 select onchange: 멤버 선택
// 마스터 로그인 시 멤버 전환 가능
function setupMemberSelect() {
  if (!isMaster) return;
  const sel = $("memberSelect");
  sel.classList.remove("hidden");
  for (const id of ["1", "2", "3"]) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = data[id].name;
    if (id === currentId) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.onchange = function () {
    currentId = this.value;
    renderAll();
  };
}

// 13-1 createElement/setAttribute + 13-2 oninput: 입력칸 만들기
// ---------- 공통 입력 헬퍼 ----------
function makeField(tag, obj, key, placeholder, cls) {
  const el = document.createElement(tag);
  if (tag === "input") el.type = "text";
  el.value = obj[key] || "";
  if (placeholder) {
    el.placeholder = placeholder;
    el.setAttribute("aria-label", placeholder);
  }
  if (cls) el.className = cls;
  el.oninput = function () {
    obj[key] = this.value;
    markDirty();
  };
  return el;
}
function textInput(obj, key, placeholder, cls) {
  return makeField("input", obj, key, placeholder, cls);
}
function areaInput(obj, key, placeholder, cls) {
  return makeField("textarea", obj, key, placeholder, cls);
}
// 13-1 createElement + 13-2 onclick: 버튼 만드는 함수
function smallBtn(label, cls, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "pixel-btn " + (cls || "");
  b.textContent = label;
  b.onclick = onclick;
  return b;
}

// 13-1 createElement: 미리보기 (사진은 작은 그림, 음악은 재생 막대)
function previewEl(kind, src) {
  const el = document.createElement(kind === "audio" ? "audio" : "img");
  if (kind === "audio") {
    el.controls = true;
    el.preload = "none";
    el.className = "mini-audio";
  } else {
    el.className = "thumb";
    el.alt = "";
  }
  el.src = src;
  return el;
}
// 13-2 onclick + splice: 목록에서 하나를 지우고 다시 그리는 버튼 (ask: 확인 문구)
function removeBtn(list, item, redraw, ask, label) {
  return smallBtn(label || "삭제", "danger", function () {
    if (ask && !confirm(ask)) return;
    list.splice(list.indexOf(item), 1);
    markDirty();
    redraw();
  });
}

// 화면 전체 다시 그리기
function renderAll() {
  const m = data[currentId];
  document.documentElement.style.setProperty("--member", m.color);
  $("adminName").textContent = m.name + (isMaster ? " (MASTER)" : "");
  // 현재 선택한 멤버의 소개 창
  $("introLink").href = "../introduce/introduce.html?id=" + currentId;
  renderProfile();
  renderStory();
  renderFavorites();
  renderDeep();
  renderGoals();
  renderComments();
  renderMore(); // 기본 정보·미래 편지 (admin-more.js)
  renderFiles(); // 파일 서버 목록·실시간 알림 (admin-files.js)
}

// ---------- 프로필: 한 줄 소개 / 배경색 / 사진 (13-1 innerHTML) ----------
function renderAvatarPreview() {
  const m = data[currentId];
  const box = $("avatarPreview");
  box.innerHTML = "";
  const src = imageSrc(m.avatar); // 서버에 올린 사진 주소도 허용
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = m.name + " 프로필 사진";
    box.appendChild(img);
  } else {
    box.textContent = m.name.charAt(0);
  }
}

// 기본문법 Math·toString(16): 숫자를 16진수 색으로
function toHex(n) {
  return Math.max(0, Math.min(255, n | 0))
    .toString(16)
    .padStart(2, "0");
}
// 13-1 value + CSS 변수(수업 외): 대표 색 적용 (typing: 입력 중인 RGB 칸은 덮어쓰지 않음)
function applyColor(hex, typing) {
  data[currentId].color = hex;
  document.documentElement.style.setProperty("--member", hex);
  $("colorPicker").value = hex;
  $("hexInput").value = hex;
  ["rgbR", "rgbG", "rgbB"].forEach(function (id, i) {
    if ($(id) !== typing) $(id).value = parseInt(hex.substr(1 + i * 2, 2), 16);
  });
  renderAvatarPreview();
}

function renderProfile() {
  const m = data[currentId];
  const intro = $("introInput");
  intro.value = m.oneLineIntro;
  intro.oninput = function () {
    m.oneLineIntro = this.value;
    markDirty();
  };

  // 소통란 인사 문구 (소통란 맨 위에 표시)
  const greeting = $("greetingInput");
  greeting.value = m.greeting || "";
  greeting.oninput = function () {
    m.greeting = this.value;
    markDirty();
  };

  applyColor(m.color);
  // 13-2 oninput + this.value: 색 선택창 값 반영
  $("colorPicker").oninput = function () {
    applyColor(this.value);
    markDirty();
  };
  // 13-2 oninput + forEach: RGB 입력
  ["rgbR", "rgbG", "rgbB"].forEach(function (id) {
    $(id).oninput = function () {
      // 범위를 벗어났을 때만 칸의 값을 바로잡음
      if (this.value > 255) this.value = 255;
      if (this.value < 0) this.value = 0;
      const hex =
        "#" +
        toHex($("rgbR").value) +
        toHex($("rgbG").value) +
        toHex($("rgbB").value);
      applyColor(hex, this);
      markDirty();
    };
  });
  // 13-2 oninput + 정규식: HEX 입력
  $("hexInput").oninput = function () {
    let v = this.value.trim();
    if (v[0] !== "#") v = "#" + v;
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      applyColor(v.toLowerCase());
      markDirty();
    }
  };

  // 13-1 appendChild: 프로필 사진 올리기 버튼 (편집 창(1:1)에서 자른 뒤 업로드)
  const slot = $("avatarSlot");
  slot.innerHTML = "";
  slot.appendChild(
    uploadBtn("사진 올리기", "image/*", EDIT_AVATAR, function (up) {
      if (up.kind !== "image") throw new Error("사진 파일을 골라 주세요.");
      data[currentId].avatar = up.url;
      renderAvatarPreview();
      drawFiles();
      $("avatarMsg").textContent = "사진을 바꿨어요. 저장을 눌러 반영하세요.";
      markDirty();
    })
  );
  // 13-2 onclick + textContent: 프로필 사진 빼기
  $("avatarClear").onclick = function () {
    data[currentId].avatar = "";
    renderAvatarPreview();
    drawFiles();
    $("avatarMsg").textContent = "기본 프로필(성)로 돌아갔어요.";
    markDirty();
  };
}

// 13-1 createElement/appendChild + 13-2 onclick: 스토리 목록
// ---------- Introduce: 스토리 ----------
function renderStory() {
  const box = $("storyEdit");
  box.innerHTML = "";
  const list = data[currentId].story;
  list.forEach(function (s, i) {
    const item = document.createElement("div");
    item.className = "edit-item";
    item.appendChild(textInput(s, "stage", "시기 (예: 초등학교)"));
    item.appendChild(textInput(s, "year", "연도"));
    const t = textInput(s, "title", "제목");
    t.classList.add("wide");
    item.appendChild(t);
    const d = areaInput(s, "desc", "내용", "wide");
    item.appendChild(d);
    const act = document.createElement("div");
    act.className = "item-actions";
    // 스토리 사진 (각 단계마다): 미리보기 + 올리기 + 빼기
    const src = imageSrc(s.img);
    if (src) act.appendChild(previewEl("image", src));
    act.appendChild(
      uploadBtn("사진 올리기", "image/*", null, function (up) {
        if (up.kind !== "image") throw new Error("사진 파일을 골라 주세요.");
        s.img = up.url;
        markDirty();
        renderStory();
      })
    );
    if (s.img)
      act.appendChild(
        smallBtn("사진 빼기", "", function () {
          s.img = "";
          markDirty();
          renderStory();
        })
      );
    // ▲ ▼ 삭제 묶음 (줄의 오른쪽 끝). 끝 칸의 ▲·▼ 는 비활성
    const end = document.createElement("div");
    end.className = "item-end";
    [
      ["▲", -1, "위로"],
      ["▼", 1, "아래로"]
    ].forEach(function (move) {
      const b = smallBtn(move[0], "move-btn", function () {
        moveStory(i, move[1]);
      });
      b.dataset.dir = move[1];
      b.disabled = !list[i + move[1]];
      b.setAttribute("aria-label", move[2]);
      b.title = move[2];
      end.appendChild(b);
    });
    end.appendChild(removeBtn(list, s, renderStory));
    act.appendChild(end);
    item.appendChild(act);
    box.appendChild(item);
  });
  drawFiles(); // 파일 목록도 같은 순서로 (admin-files.js)
  // 13-2 onclick + 배열 push: 스토리 단계 추가
  $("storyAdd").onclick = function () {
    list.push({
      stage: "새 단계",
      year: String(new Date().getFullYear()),
      title: "",
      desc: "",
      img: "", // 스토리 사진
    });
    markDirty();
    renderStory();
  };
}

// 스토리 i번째 칸을 dir(-1: 위, 1: 아래) 방향의 칸과 자리 바꿈
function moveStory(i, dir) {
  const list = data[currentId].story;
  const j = i + dir;
  const moved = list[i];
  list[i] = list[j];
  list[j] = moved;
  markDirty();
  renderStory();
  // 옮긴 칸을 따라 스크롤
  const item = $("storyEdit").children[j];
  const same = item.querySelector('.move-btn[data-dir="' + dir + '"]');
  if (!same.disabled) same.focus({ preventScroll: true });
  item.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ---------- Introduce: 좋아하는 것 ----------
const FAV_LABEL = { food: "🍔 음식", music: "🎵 음악", hobby: "🎮 취미" };
// 13-1 createElement/innerHTML: 좋아하는 것 입력 그룹
function renderFavorites() {
  const box = $("favEdit");
  box.innerHTML = "";
  const favs = data[currentId].favorites;
  Object.keys(FAV_LABEL).forEach(function (cat) {
    const group = document.createElement("div");
    group.className = "fav-group";
    group.innerHTML = "<h4>" + FAV_LABEL[cat] + "</h4>";
    const list = document.createElement("div");
    list.className = "edit-list";
    favs[cat].forEach(function (f) {
      const item = document.createElement("div");
      item.className = "edit-item";
      item.appendChild(textInput(f, "title", "제목"));
      item.appendChild(textInput(f, "desc", "설명"));

      const act = document.createElement("div");
      act.className = "item-actions";
      const src = imageSrc(f.img); // 폴더 경로 사진도 미리보기
      if (src) act.appendChild(previewEl("image", src));
      const aSrc = audioSrc(f.audio); // 음악 미리듣기
      if (aSrc) act.appendChild(previewEl("audio", aSrc));
      // 자료 올리기: 사진은 img, 음악은 audio 에 서버 주소 저장
      act.appendChild(
        uploadBtn("자료 올리기", "image/*,audio/*", EDIT_FAV, function (up) {
          if (up.kind === "audio") f.audio = up.url;
          else f.img = up.url;
          markDirty();
          renderFavorites();
        })
      );
      if (f.img || f.audio)
        act.appendChild(
          smallBtn("자료 빼기", "", function () {
            f.img = "";
            f.audio = ""; // 음악도 함께 빼기 (서버 파일은 '내 파일'에서 삭제)
            markDirty();
            renderFavorites();
          })
        );
      act.appendChild(removeBtn(favs[cat], f, renderFavorites));
      item.appendChild(act);
      list.appendChild(item);
    });
    group.appendChild(list);
    group.appendChild(
      smallBtn("+ 항목 추가", "", function () {
        favs[cat].push({ title: "새 항목", desc: "", img: "", audio: "" });
        markDirty();
        renderFavorites();
      })
    );
    box.appendChild(group);
  });
  drawFiles(); // 파일 목록도 같은 순서로 (admin-files.js)
}

// 13-1 createElement + 13-2 onclick: 특징 카드 목록
// ---------- Introduce: Personal 특징 카드 ----------
function renderDeep() {
  const box = $("deepEdit");
  box.innerHTML = "";
  const list = data[currentId].deep;
  if (!list.length) {
    box.innerHTML = '<p class="muted small">카드가 없어요. 아래에서 추가하세요.</p>';
  }
  list.forEach(function (d) {
    const item = document.createElement("div");
    item.className = "edit-item";
    item.appendChild(textInput(d, "frontTitle", "앞면 제목"));
    item.appendChild(textInput(d, "backTitle", "뒷면 제목"));
    item.appendChild(areaInput(d, "frontText", "앞면 내용"));
    item.appendChild(areaInput(d, "backText", "뒷면 내용"));
    // 카드 삭제 (스토리·좋아하는 것과 같은 방식)
    const act = document.createElement("div");
    act.className = "row";
    act.appendChild(removeBtn(list, d, renderDeep));
    item.appendChild(act);
    box.appendChild(item);
  });
  // 13-2 onclick + 배열 push: 특징 카드 추가
  $("deepAdd").onclick = function () {
    list.push({
      frontTitle: "새 카드",
      frontText: "",
      backTitle: "",
      backText: ""
    });
    markDirty();
    renderDeep();
  };
}

// 13-1 createElement(select·checkbox) + 13-2 onchange: 목표
// ---------- 목표 체크리스트 (달력으로 날짜 선택) ----------
function renderGoals() {
  const ul = $("goalAdminList");
  ul.innerHTML = "";
  const m = data[currentId];
  m.goals.forEach(function (g) {
    const li = document.createElement("li");

    const term = document.createElement("select");
    ["단기", "중기", "장기"].forEach(function (t) {
      const o = new Option(t, t);
      if (t === g.term) o.selected = true;
      term.add(o);
    });
    term.onchange = function () {
      g.term = this.value;
      markDirty();
    };
    // 달성 체크 (미래 페이지 EXP 와 같은 checked 값)
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = g.checked;
    check.title = "달성";
    check.onchange = function () {
      g.checked = this.checked;
      markDirty();
    };
    li.appendChild(check);
    li.appendChild(term);

    const text = textInput(g, "text", "목표 내용", "goal-text");
    li.appendChild(text);
    li.appendChild(
      createDatePicker(g.targetDate, function (v) {
        g.targetDate = v;
        markDirty();
      })
    );
    li.appendChild(removeBtn(m.goals, g, renderGoals));
    ul.appendChild(li);
  });

  const slot = $("goalDateSlot");
  slot.innerHTML = "";
  newGoalDate = "";
  slot.appendChild(
    createDatePicker("", function (v) {
      newGoalDate = v;
    })
  );
}

// 13-2 addEventListener('click') + 배열 push: 목표 추가
$("goalAdd").addEventListener("click", function () {
  const text = sanitize($("goalText").value);
  if (!text || !newGoalDate) return alert("목표 내용과 날짜를 입력해 주세요.");
  data[currentId].goals.push({
    id: "g" + Date.now(),
    term: $("goalTerm").value,
    text: text,
    targetDate: newGoalDate,
    checked: false
  });
  $("goalText").value = "";
  markDirty();
  renderGoals();
});

// ---------- 방명록: 수락 / 답글 / 삭제 (13-1 innerHTML, 배열 filter) ----------
function renderComments() {
  const ul = $("commentAdminList");
  ul.innerHTML = "";
  const m = data[currentId];
  rememberPosts(); // 화면에서 본 글 (admin-more.js)
  // 수락 대기 글을 먼저 보여 주고 개수 표시 (배열 filter)
  const waiting = m.guestbook.filter(function (c) {
    return c.status === "pending";
  });
  $("pendingCount").textContent = waiting.length
    ? "· 대기 " + waiting.length + "건"
    : "";
  if (!m.guestbook.length) {
    ul.innerHTML = '<li><span class="muted">아직 방명록이 없어요.</span></li>';
    return;
  }
  const ordered = waiting.concat(
    m.guestbook.filter(function (c) {
      return c.status !== "pending";
    })
  );
  ordered.forEach(function (c) {
    const li = document.createElement("li");
    if (c.status === "pending") li.className = "pending";
    li.innerHTML =
      (c.status === "pending"
        ? '<span class="pending-badge">수락 대기</span> '
        : "") +
      "<span><b>" +
      escapeHTML(c.nickname) +
      "</b>: " +
      escapeHTML(c.content) +
      " <small class='muted'>(" +
      escapeHTML(c.createdAt || "") +
      (c.isHidden ? " · 숨김" : "") +
      " · 답글 " +
      c.replies.length +
      ")</small></span>";
    li.appendChild(replyList(c)); // 답글 개별 삭제 (admin-more.js)

    // 13-2 onclick + confirm: 글 수락·거절
    if (c.status === "pending") {
      li.appendChild(
        smallBtn("수락", "", function () {
          c.status = "approved";
          markDirty();
          renderComments();
        })
      );
      const ask = "이 글을 거절할까요? (저장하면 삭제돼요)";
      li.appendChild(removeBtn(m.guestbook, c, renderComments, ask, "거절"));
      ul.appendChild(li);
      return; // 수락 전 글에는 답글·숨기기 버튼을 두지 않음
    }

    // 13-2 onclick + 배열 push: 답글·숨기기·삭제
    const replyInput = document.createElement("input");
    replyInput.placeholder = "답글";
    li.appendChild(replyInput);
    li.appendChild(
      smallBtn("답글", "", function () {
        const v = sanitize(replyInput.value);
        if (!v) return;
        c.replies.push({
          author: m.name,
          content: v,
          createdAt: nowString()
        });
        markDirty();
        renderComments();
      })
    );
    // 숨기기/보이기 (숨긴 글은 소통란에서 내용이 가려짐)
    li.appendChild(
      smallBtn(c.isHidden ? "보이기" : "숨기기", "", function () {
        c.isHidden = !c.isHidden;
        markDirty();
        renderComments();
      })
    );
    const ask = "이 글을 삭제할까요? (저장하면 영구 삭제)";
    li.appendChild(removeBtn(m.guestbook, c, renderComments, ask));
    ul.appendChild(li);
  });
}

// ---------- 저장 / 초기화 (13-2 addEventListener) ----------
$("saveBtn").addEventListener("click", function () {
  // 마스터는 여러 멤버를 고칠 수 있으니 3명 모두 검사
  for (const id of isMaster ? ["1", "2", "3"] : [currentId]) {
    const m = data[id];
    m.oneLineIntro = sanitize(m.oneLineIntro);
    m.greeting = sanitize(m.greeting || "");
    const err = !m.oneLineIntro
      ? "한 줄 소개를 입력해 주세요."
      : validateMore(m); // 이름·연락처 검사
    if (err) {
      setStatus(id === currentId ? err : m.name + ": " + err, "err");
      return;
    }
  }
  const btn = this;
  btn.disabled = true;
  setStatus("저장 중…", "");
  let added = 0;
  mergeNewPosts() // 그사이 들어온 방문자 글이 덮이지 않게 (admin-more.js)
    .then(function (count) {
      added = count;
      return saveData(data);
    })
    .then(wipeResetFiles) // 전체 초기화였다면 서버 파일도 삭제 (admin-more.js)
    .then(applyRestore) // 골라 둔 백업이 있으면 복구 후 새로고침
    .then(function () {
      dirty = false;
      btn.classList.remove("dirty");
      notifyGuestbook(); // 소통란 화면들에 실시간 반영 (admin-files.js)
      setStatus(
        "저장했어요. 모든 방문자에게 반영돼요." +
          (added ? " 새 글 " + added + "건이 수락 대기에 있어요." : ""),
        "ok"
      );
    })
    .catch(function (err) {
      // 로컬 저장은 이미 끝난 상태. 서버만 실패한 경우를 알려줌
      setStatus(
        "저장하지 못했어요 (" + err.message + "). 다시 눌러 주세요.",
        "err"
      );
    })
    .then(function () {
      btn.disabled = false;
    });
});

// 초기화 창 열기 (admin-more.js)
$("resetBtn").addEventListener("click", function () {
  openResetModal();
});

// 13-2 beforeunload: 저장하지 않고 나갈 때 경고
window.addEventListener("beforeunload", function (e) {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
