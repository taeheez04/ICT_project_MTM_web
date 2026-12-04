// ===== 숨은 관리자 페이지: 인증 + Sanitize + 편집 + 저장 =====
// data 는 "작업본"입니다. 저장 버튼을 눌러야 localStorage 와 공유 서버에 반영됩니다.
let data = loadData();
let currentId = getMemberId();
let isMaster = false;
let panelOpen = false;
let dirty = false;
let newGoalDate = "";
let failCount = 0; // [AI] 로그인 실패 횟수
let ownerPassword = ""; // [AI] 파일 업로드용 (페이지 주인 또는 마스터 비밀번호)

// 로그인 후에는 서버 변경으로 화면이 새로고침되어 작업 중인 내용이 사라지지 않도록 막음
window.mtmCanReload = function () {
  return !panelOpen;
};

// [수업적용] 13-1 getElementById 를 짧게 줄인 $ 함수
const $ = function (id) {
  return document.getElementById(id);
};

$("loginTarget").textContent =
  "대상: " + data[currentId].name + " (멤버 또는 마스터 비밀번호)";

// [수업외] 정규식 replace(수업 외): 입력값의 위험한 문자 제거
// 입력값 Sanitize: < > ' " ; -- 등 위험 문자 제거 (입력 중에는 공백을 자르지 않음)
function cleanLive(str) {
  return String(str)
    .replace(/--/g, "")
    .replace(/;/g, "")
    .replace(/[<>]/g, "")
    .replace(/['"]/g, "");
}
function sanitize(str) {
  return cleanLive(str).trim();
}

// [수업확장] 13-1 getElementById + classList(수업 외): 저장 안 됨 표시
function markDirty() {
  dirty = true;
  $("saveBtn").classList.add("dirty");
  setStatus("저장하지 않은 변경사항이 있어요.", "");
}
// [수업적용] 13-1 textContent/className: 상태 문구와 색 바꾸기
function setStatus(text, kind) {
  const el = $("saveStatus");
  el.textContent = text;
  el.className = "save-status" + (kind ? " " + kind : "");
}

// [수업적용] 13-2 onsubmit + preventDefault: 관리자 비밀번호 확인
// [이벤트] onsubmit: 비밀번호 확인
$("loginForm").onsubmit = function (e) {
  e.preventDefault();
  const pw = $("pwInput").value;
  if (pw === MASTER_PASSWORD) {
    isMaster = true;
  } else if (pw !== data[currentId].password) {
    failCount++; // [AI] 실패 횟수 세기 → 3번이면 잠금 (admin-more.js)
    $("pwInput").value = "";
    if (failCount >= 3) return lockLogin();
    $("loginWarn").textContent = "비밀번호가 틀렸어요. (" + failCount + "/3)";
    return;
  }
  failCount = 0;
  // [AI] 파일 업로드 때 서버가 다시 확인할 비밀번호
  // (페이지 주인 비밀번호 또는 마스터 0000 — 마스터는 모든 페이지에 올리기·삭제 가능)
  ownerPassword = pw;
  $("loginWrap").classList.add("hidden");
  $("panel").classList.remove("hidden");
  panelOpen = true;
  $("modeNote").textContent = REMOTE_ON
    ? "저장하면 모든 방문자에게 반영돼요."
    : "서버 주소(http://localhost:5000)로 열지 않아 이 브라우저에만 저장돼요. (npm start 후 접속)";
  $("modeNote").classList.toggle("local", !REMOTE_ON);
  // [AI] 마스터(0000)만 대시보드 링크를 봄. 대시보드 페이지는 이 표시를 확인
  // (sessionStorage: 이 탭을 닫으면 사라짐, 비밀번호는 저장하지 않음)
  $("dashLink").classList.toggle("hidden", !isMaster);
  try {
    if (isMaster) sessionStorage.setItem("mtmMaster", "1");
    else sessionStorage.removeItem("mtmMaster");
  } catch (err) {}
  setupMemberSelect();
  renderAll();
};

// [수업적용] 13-1 createElement(option) + 13-2 select onchange: 멤버 선택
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

// [수업적용] 13-1 createElement/setAttribute + 13-2 oninput: 입력칸 만들기
// ---------- 공통 입력 헬퍼 ----------
function textInput(obj, key, placeholder, cls) {
  const el = document.createElement("input");
  el.type = "text";
  el.value = obj[key] || "";
  if (placeholder) {
    el.placeholder = placeholder;
    el.setAttribute("aria-label", placeholder);
  }
  if (cls) el.className = cls;
  el.oninput = function () {
    obj[key] = cleanLive(this.value);
    markDirty();
  };
  return el;
}
// [수업적용] 13-1 createElement(textarea) + 13-2 oninput: 여러 줄 입력칸
function areaInput(obj, key, placeholder, cls) {
  const el = document.createElement("textarea");
  el.value = obj[key] || "";
  el.placeholder = placeholder;
  el.setAttribute("aria-label", placeholder);
  if (cls) el.className = cls;
  el.oninput = function () {
    obj[key] = cleanLive(this.value);
    markDirty();
  };
  return el;
}
// [수업적용] 13-1 createElement + 13-2 onclick: 버튼 만드는 함수
function smallBtn(label, cls, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "pixel-btn " + (cls || "");
  b.textContent = label;
  b.onclick = onclick;
  return b;
}

// [수업확장] 화면 전체 다시 그리기 + CSS 변수 setProperty(수업 외)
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
  renderMore(); // [AI] 기본 정보·10년 후 명함 (admin-more.js)
  renderFiles(); // [AI] 파일 서버 목록·실시간 알림 (admin-files.js)
}

// [수업적용] 13-1 innerHTML/createElement(img): 프로필 사진 미리보기
// ---------- 프로필: 한 줄 소개 / 배경색 / 사진 ----------
function renderAvatarPreview() {
  const m = data[currentId];
  const box = $("avatarPreview");
  box.innerHTML = "";
  const src = imageSrc(m.avatar); // [AI] 서버에 올린 사진 주소도 허용
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = m.name + " 프로필 사진";
    box.appendChild(img);
  } else {
    box.textContent = m.name.charAt(0);
  }
}

// [수업적용] 기본문법 Math·toString(16): 숫자를 16진수 색으로
function toHex(n) {
  return Math.max(0, Math.min(255, n | 0))
    .toString(16)
    .padStart(2, "0");
}
// [수업확장] 13-1 style.background + CSS 변수(수업 외): 대표 색 적용
function applyColor(hex) {
  data[currentId].color = hex;
  document.documentElement.style.setProperty("--member", hex);
  $("colorPicker").value = hex;
  $("hexInput").value = hex;
  $("rgbR").value = parseInt(hex.substr(1, 2), 16);
  $("rgbG").value = parseInt(hex.substr(3, 2), 16);
  $("rgbB").value = parseInt(hex.substr(5, 2), 16);
  $("colorSwatch").style.background = hex;
  renderAvatarPreview();
}

function renderProfile() {
  const m = data[currentId];
  const intro = $("introInput");
  intro.value = m.oneLineIntro;
  intro.oninput = function () {
    m.oneLineIntro = cleanLive(this.value);
    markDirty();
  };

  // [AI] 소통란 인사 문구 (소통란 맨 위에 표시)
  const greeting = $("greetingInput");
  greeting.value = m.greeting || "";
  greeting.oninput = function () {
    m.greeting = cleanLive(this.value);
    markDirty();
  };

  applyColor(m.color);
  // [수업적용] 13-2 oninput + this.value: 색 선택창 값 반영
  $("colorPicker").oninput = function () {
    applyColor(this.value);
    markDirty();
  };
  // [수업확장] 13-2 oninput + forEach, CSS 변수(수업 외): RGB 입력
  ["rgbR", "rgbG", "rgbB"].forEach(function (id) {
    $(id).oninput = function () {
      const hex =
        "#" +
        toHex($("rgbR").value) +
        toHex($("rgbG").value) +
        toHex($("rgbB").value);
      data[currentId].color = hex;
      document.documentElement.style.setProperty("--member", hex);
      $("colorPicker").value = hex;
      $("hexInput").value = hex;
      $("colorSwatch").style.background = hex;
      renderAvatarPreview();
      markDirty();
    };
  });
  // [수업확장] 13-2 oninput + 정규식 검사(수업 외): HEX 색 입력
  $("hexInput").oninput = function () {
    let v = this.value.trim();
    if (v[0] !== "#") v = "#" + v;
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      applyColor(v.toLowerCase());
      markDirty();
    }
  };

  renderAvatarPreview();
  // [수업외] onclick 외 Promise·업로드(수업 외): 프로필 사진 올리기
  $("avatarPick").onclick = function () {
    $("avatarFile").click();
  };
  $("avatarFile").onchange = function () {
    const file = this.files[0];
    this.value = "";
    if (!file) return;
    // [AI] 주인 계정이면 파일 서버에 올리고 주소만 저장 (admin-files.js)
    adminUpload(file, EDIT_AVATAR) // [AI] 편집 창(1:1)에서 자른 뒤 업로드
      .then(function (f) {
        if (f.kind !== "image") throw new Error("사진 파일을 골라 주세요.");
        data[currentId].avatar = f.url;
        data[currentId].avatarRemoved = false;
        renderAvatarPreview();
        drawFiles();
        $("avatarMsg").textContent = "사진을 바꿨어요. 저장을 눌러 반영하세요.";
        markDirty();
      })
      .catch(function (err) {
        if (!err.cancel) $("avatarMsg").textContent = err.message; // [AI]
      });
  };
  // [수업적용] 13-2 onclick + textContent: 프로필 사진 기본으로 되돌리기
  $("avatarClear").onclick = function () {
    data[currentId].avatar = "";
    data[currentId].avatarRemoved = true; // [AI] 기본 사진으로 되돌아가지 않게 표시
    renderAvatarPreview();
    drawFiles();
    $("avatarMsg").textContent = "기본 프로필(성)로 돌아갔어요.";
    markDirty();
  };
}

// [수업적용] 13-1 createElement/appendChild + 13-2 onclick: 스토리 목록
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
    // [AI] 스토리 사진 (각 단계마다): 미리보기 + 올리기 + 빼기
    const src = imageSrc(s.img);
    if (src) {
      const th = document.createElement("img");
      th.className = "thumb";
      th.src = src;
      th.alt = "";
      act.appendChild(th);
    }
    act.appendChild(
      uploadBtn("사진 올리기", "image/*", EDIT_STORY, function (up) {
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
    // [AI] 순서 바꾸기: 첫 칸의 ▲, 마지막 칸의 ▼ 는 누를 수 없음
    // ▲ ▼ 삭제는 한 묶음으로 줄의 오른쪽 끝에 붙임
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
    end.appendChild(
      smallBtn("삭제", "danger", function () {
        list.splice(i, 1);
        markDirty();
        renderStory();
      })
    );
    act.appendChild(end);
    item.appendChild(act);
    box.appendChild(item);
  });
  drawFiles(); // [AI] 파일 목록도 같은 순서로 (admin-files.js)
  // [수업적용] 13-2 onclick + 배열 push: 스토리 단계 추가
  $("storyAdd").onclick = function () {
    list.push({
      stage: "새 단계",
      year: String(new Date().getFullYear()),
      title: "",
      desc: "",
      img: "", // [AI] 스토리 사진
    });
    markDirty();
    renderStory();
  };
}

// [수업확장] 배열 순서 바꾸기 + scrollIntoView(수업 외): 단계 이동
// [AI] 스토리 i번째 칸을 dir(-1: 위, 1: 아래) 방향의 칸과 자리 바꿈
// 소개 타임라인은 배열 순서대로 그리므로 저장하면 순서가 그대로 반영됨
function moveStory(i, dir) {
  const list = data[currentId].story;
  const j = i + dir;
  const moved = list[i];
  list[i] = list[j];
  list[j] = moved;
  markDirty();
  renderStory();
  // [DOM] 옮긴 칸이 화면 밖으로 나가면 따라 스크롤 (연속으로 누르기 편하게)
  const item = $("storyEdit").children[j];
  const same = item.querySelector('.move-btn[data-dir="' + dir + '"]');
  if (!same.disabled) same.focus({ preventScroll: true });
  item.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ---------- Introduce: 좋아하는 것 ----------
const FAV_LABEL = { food: "🍔 음식", music: "🎵 음악", hobby: "🎮 취미" };
// [수업적용] 13-1 createElement/innerHTML: 좋아하는 것 입력 그룹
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
    favs[cat].forEach(function (f, i) {
      const item = document.createElement("div");
      item.className = "edit-item";
      item.appendChild(textInput(f, "title", "제목"));
      item.appendChild(textInput(f, "desc", "설명"));

      const act = document.createElement("div");
      act.className = "item-actions";
      const src = imageSrc(f.img); // [AI] 폴더 경로 사진도 미리보기
      if (src) {
        const th = document.createElement("img");
        th.className = "thumb";
        th.src = src;
        th.alt = "";
        act.appendChild(th);
      }
      // [수업외] audio 요소(수업 외): 음악 미리듣기
      // [AI] 음악 미리듣기 (HTML5 audio)
      const aSrc = audioSrc(f.audio);
      if (aSrc) {
        const au = document.createElement("audio");
        au.controls = true;
        au.preload = "none";
        au.className = "mini-audio";
        au.src = aSrc;
        act.appendChild(au);
      }
      // [AI] 자료 올리기: 사진은 img, 음악은 audio 에 서버 주소 저장
      act.appendChild(
        uploadBtn("자료 올리기", "image/*,audio/*", EDIT_FAV, function (up) {
          if (up.kind === "audio") f.audio = up.url;
          else f.img = up.url;
          f.noDefault = false;
          markDirty();
          renderFavorites();
        })
      );
      if (f.img || f.audio)
        act.appendChild(
          smallBtn("자료 빼기", "", function () {
            f.img = "";
            f.noDefault = true; // [AI] 기본 자료로 다시 채워지지 않게
            f.audio = ""; // [AI] 음악도 함께 빼기 (서버 파일은 '내 파일'에서 삭제)
            markDirty();
            renderFavorites();
          })
        );
      act.appendChild(
        smallBtn("삭제", "danger", function () {
          favs[cat].splice(i, 1);
          markDirty();
          renderFavorites();
        })
      );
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
  drawFiles(); // [AI] 파일 목록도 같은 순서로 (admin-files.js)
}

// [수업적용] 13-1 createElement + 13-2 onclick: 특징 카드 목록
// ---------- Introduce: Personal 특징 카드 ----------
function renderDeep() {
  const box = $("deepEdit");
  box.innerHTML = "";
  const list = data[currentId].deep;
  if (!list.length) {
    box.innerHTML = '<p class="muted small">카드가 없어요. 아래에서 추가하세요.</p>';
  }
  list.forEach(function (d, i) {
    const item = document.createElement("div");
    item.className = "edit-item";
    item.appendChild(textInput(d, "frontTitle", "앞면 제목"));
    item.appendChild(textInput(d, "backTitle", "뒷면 제목"));
    item.appendChild(areaInput(d, "frontText", "앞면 내용"));
    item.appendChild(areaInput(d, "backText", "뒷면 내용"));
    // [AI] 카드 삭제 (스토리·좋아하는 것과 같은 방식)
    const act = document.createElement("div");
    act.className = "row";
    act.appendChild(
      smallBtn("삭제", "danger", function () {
        list.splice(i, 1);
        markDirty();
        renderDeep();
      })
    );
    item.appendChild(act);
    box.appendChild(item);
  });
  // [수업적용] 13-2 onclick + 배열 push: 특징 카드 추가
  // [AI] 카드 추가: 새 카드를 맨 뒤에 넣고 다시 그림 (저장해야 소개 페이지에 반영)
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

// [수업적용] 13-1 createElement(select·checkbox) + 13-2 onchange: 목표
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
    // [AI] 달성 체크 (미래 페이지 EXP 와 같은 checked 값)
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
    li.appendChild(
      smallBtn("삭제", "danger", function () {
        m.goals = m.goals.filter(function (x) {
          return x.id !== g.id;
        });
        markDirty();
        renderGoals();
      })
    );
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

// [수업적용] 13-2 addEventListener('click') + 배열 push: 목표 추가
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

// [수업적용] 13-1 innerHTML/textContent + 배열 filter: 방명록 관리
// ---------- 방명록: 답글 / 삭제 ----------
function renderComments() {
  const ul = $("commentAdminList");
  ul.innerHTML = "";
  const m = data[currentId];
  rememberPosts(); // 화면에서 본 글 (admin-more.js)
  if (!m.guestbook.length) {
    ul.innerHTML = '<li><span class="muted">아직 방명록이 없어요.</span></li>';
    return;
  }
  // [AI] 수락 대기 글을 먼저 보여 주고 개수 표시 (배열 filter)
  const waiting = m.guestbook.filter(function (c) {
    return c.status === "pending";
  });
  $("pendingCount").textContent = waiting.length
    ? "· 대기 " + waiting.length + "건"
    : "";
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
    li.appendChild(replyList(c)); // [AI] 답글 개별 삭제 (admin-more.js)

    // [수업적용] 13-2 onclick + confirm + filter: 글 수락·거절
    // [AI] 쇼핑몰 후기 게시판처럼: 수락하면 게시, 거절하면 삭제
    if (c.status === "pending") {
      li.appendChild(
        smallBtn("수락", "", function () {
          c.status = "approved";
          markDirty();
          renderComments();
        })
      );
      li.appendChild(
        smallBtn("거절", "danger", function () {
          if (!confirm("이 글을 거절할까요? (저장하면 삭제돼요)")) return;
          m.guestbook = m.guestbook.filter(function (x) {
            return x.id !== c.id;
          });
          markDirty();
          renderComments();
        })
      );
      ul.appendChild(li);
      return; // 수락 전 글에는 답글·숨기기 버튼을 두지 않음
    }

    // [수업적용] 13-2 onclick + 배열 push/filter: 답글·숨기기·삭제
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
    // [AI] 숨기기/보이기 (숨긴 글은 소통란에서 내용이 가려짐)
    li.appendChild(
      smallBtn(c.isHidden ? "보이기" : "숨기기", "", function () {
        c.isHidden = !c.isHidden;
        markDirty();
        renderComments();
      })
    );
    li.appendChild(
      smallBtn("삭제", "danger", function () {
        if (!confirm("이 글을 삭제할까요? (저장하면 영구 삭제)")) return;
        m.guestbook = m.guestbook.filter(function (x) {
          return x.id !== c.id;
        });
        markDirty();
        renderComments();
      })
    );
    ul.appendChild(li);
  });
}

// [수업적용] 13-2 addEventListener('click'): 저장 전 입력 검사
// ---------- 저장 / 초기화 ----------
$("saveBtn").addEventListener("click", function () {
  // 마스터는 여러 멤버를 고칠 수 있으니 3명 모두 검사
  for (const id of isMaster ? ["1", "2", "3"] : [currentId]) {
    const m = data[id];
    m.oneLineIntro = sanitize(m.oneLineIntro);
    m.greeting = sanitize(m.greeting || "");
    const err = !m.oneLineIntro
      ? "한 줄 소개를 입력해 주세요."
      : validateMore(m); // [AI] 이름·연락처 검사
    if (err) {
      setStatus(id === currentId ? err : m.name + ": " + err, "err");
      return;
    }
  }
  // [수업외] Promise·fetch(수업 외): 새 글 합친 뒤 서버에 저장
  const btn = this;
  btn.disabled = true;
  setStatus("저장 중…", "");
  let added = 0;
  mergeNewPosts() // 그사이 들어온 방문자 글이 덮이지 않게 (admin-more.js)
    .then(function (count) {
      added = count;
      return saveData(data);
    })
    .then(function (r) {
      dirty = false;
      btn.classList.remove("dirty");
      notifyGuestbook(); // [AI] 소통란 화면들에 실시간 반영 (admin-files.js)
      setStatus(
        (r.remote
          ? "저장했어요. 모든 방문자에게 반영돼요."
          : "이 브라우저에 저장했어요.") +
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

// [수업적용] 13-2 addEventListener('click'): 초기화 창 열기
// [AI] confirm 한 번 대신: 위험 경고 → 재확인 → 비밀번호 (admin-more.js)
$("resetBtn").addEventListener("click", function () {
  openResetModal();
});

// [수업적용] 13-2 window beforeunload + preventDefault: 떠나기 전 경고
// 저장하지 않고 나갈 때 경고
window.addEventListener("beforeunload", function (e) {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
