// ===== 사진 편집 창: 정사각형으로 자르기 (Canvas·FileReader·Promise 는 수업 외) =====
// editImage(file, { title, size }) → Promise<"data:image/jpeg;base64,...">
//   size: 저장 크기(px). 취소하면 { cancel: true } 로 reject

const EDIT_W = 320; // 편집 화면(자르는 틀)의 한 변

let editor = null; // 지금 열려 있는 편집 상태

// 사진이 틀을 딱 채우는 배율
function baseScale(e) {
  return EDIT_W / Math.min(e.src.width, e.src.height);
}

// 기본문법 Math.min/max: 빈 곳이 보이지 않게 위치 제한
function clampOffset(e) {
  const scale = baseScale(e);
  e.x = Math.min(0, Math.max(EDIT_W - e.src.width * scale, e.x));
  e.y = Math.min(0, Math.max(EDIT_W - e.src.height * scale, e.y));
}

// 처음 위치: 가운데 맞춤
function centerImage(e) {
  const scale = baseScale(e);
  e.x = (EDIT_W - e.src.width * scale) / 2;
  e.y = (EDIT_W - e.src.height * scale) / 2;
}

// 편집 화면 그리기 + 저장 크기 안내
function drawEditor() {
  const e = editor;
  const cv = document.getElementById("edCanvas");
  cv.width = EDIT_W;
  cv.height = EDIT_W;
  const ctx = cv.getContext("2d");
  const scale = baseScale(e);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, EDIT_W, EDIT_W);
  ctx.drawImage(e.src, e.x, e.y, e.src.width * scale, e.src.height * scale);
  // 3분할 안내선
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) {
    const p = (EDIT_W * i) / 3;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, EDIT_W);
    ctx.moveTo(0, p);
    ctx.lineTo(EDIT_W, p);
    ctx.stroke();
  }
  const out = outputSize(e);
  document.getElementById("edInfo").textContent =
    "저장 크기 " + out + " × " + out + " px";
}

// 저장될 한 변: 정해진 크기, 단 원본보다 크게 늘리지는 않음
function outputSize(e) {
  return Math.min(e.size, e.src.width, e.src.height);
}

// 편집 창 닫기 (결과가 없으면 취소)
function closeEditor(result) {
  const e = editor;
  editor = null;
  document.getElementById("imgEditor").classList.add("hidden");
  document.removeEventListener("keydown", editorKeys);
  if (result) e.resolve(result);
  else e.reject({ cancel: true, message: "취소" });
}

// 13-2 keydown + e.key: Esc 취소, Enter 적용
function editorKeys(ev) {
  if (!editor) return;
  if (ev.key === "Escape") closeEditor(null);
  if (ev.key === "Enter") {
    ev.preventDefault();
    document.getElementById("edApply").click();
  }
}

function editImage(file, opts) {
  return new Promise(function (resolve, reject) {
    if (!/^image\//.test(file.type)) {
      return reject(new Error("사진 파일을 골라 주세요."));
    }
    if (file.size > 20 * 1024 * 1024) {
      return reject(new Error("20MB 이하의 사진을 골라 주세요."));
    }
    const reader = new FileReader();
    reader.onerror = function () {
      reject(new Error("파일을 읽지 못했어요."));
    };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () {
        reject(new Error("이미지를 열지 못했어요."));
      };
      img.onload = function () {
        editor = {
          src: img,
          x: 0,
          y: 0,
          size: opts.size,
          resolve: resolve,
          reject: reject
        };
        centerImage(editor);
        document.getElementById("edTitle").textContent = opts.title;
        document.getElementById("imgEditor").classList.remove("hidden");
        document.addEventListener("keydown", editorKeys);
        drawEditor();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ---------- 편집 창 조작 (한 번만 연결) ----------
(function setupEditor() {
  const cv = document.getElementById("edCanvas");
  let drag = null;

  // 13-2 mousedown·mousemove·mouseup + clientX: 끌어서 위치 옮기기
  cv.addEventListener("mousedown", function (ev) {
    if (!editor) return;
    drag = { x: ev.clientX, y: ev.clientY, ox: editor.x, oy: editor.y };
    cv.classList.add("dragging");
  });
  document.addEventListener("mousemove", function (ev) {
    if (!drag || !editor) return;
    editor.x = drag.ox + (ev.clientX - drag.x);
    editor.y = drag.oy + (ev.clientY - drag.y);
    clampOffset(editor);
    drawEditor();
  });
  document.addEventListener("mouseup", function () {
    drag = null;
    cv.classList.remove("dragging");
  });

  document.getElementById("edCancel").onclick = function () {
    closeEditor(null);
  };
  // 13-2 click + e.target: 바깥 클릭하면 취소
  document.getElementById("imgEditor").addEventListener("click", function (ev) {
    if (ev.target === this) closeEditor(null); // 바깥 어두운 곳 클릭 = 취소
  });

  // 적용: 보이는 틀대로 잘라 JPEG 로
  document.getElementById("edApply").onclick = function () {
    const e = editor;
    if (!e) return;
    const out = outputSize(e);
    const k = out / EDIT_W; // 편집 화면 → 저장 크기 배율
    const scale = baseScale(e) * k;
    const c = document.createElement("canvas");
    c.width = out;
    c.height = out;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; // 투명 PNG 가 검게 되지 않도록
    ctx.fillRect(0, 0, out, out);
    ctx.drawImage(
      e.src,
      e.x * k,
      e.y * k,
      e.src.width * scale,
      e.src.height * scale
    );
    closeEditor(c.toDataURL("image/jpeg", 0.88));
  };
})();
