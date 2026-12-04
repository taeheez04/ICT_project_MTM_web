// [수업외] Canvas·FileReader·Promise(수업 외) 중심 사진 편집기 파일
// ===== [AI] 사진 편집 창 (카카오톡처럼 올리기 전에 자르기·크기 조절) =====
// editImage(file, opts) → Promise<"data:image/jpeg;base64,...">
//   opts.ratios : 고를 수 있는 비율 목록 (숫자 = 가로/세로, "orig" = 원본 비율)
//   opts.size   : 저장 가로 크기(px, 용도별 고정)
// 취소하면 { cancel: true } 로 실패(reject) → 부르는 쪽에서 조용히 무시
//
// 수업 내용 적용
//  - 마우스 이벤트: mousedown / mousemove / mouseup 으로 사진 끌어 옮기기,
//    wheel(onwheel) 로 확대·축소, 이벤트 객체의 clientX / clientY
//  - 폼 이벤트: range(oninput) 확대
//  - 키 이벤트: Esc 취소, Enter 적용 / canvas 로 그리기

const EDIT_W = 320; // 편집 화면(자르는 틀)의 가로 크기
const RATIO_NAME = { 1: "1:1", 1.3333: "4:3", 1.7778: "16:9", orig: "원본" };

let editor = null; // 지금 열려 있는 편집 상태

function ratioKey(r) {
  return r === "orig" ? "orig" : String(Math.round(r * 10000) / 10000);
}

// 회전을 반영한 원본 그림(canvas)을 만든다: 90° 돌리면 가로·세로가 바뀜
function rotatedSource(img, turns) {
  const c = document.createElement("canvas");
  const odd = turns % 2 === 1;
  c.width = odd ? img.naturalHeight : img.naturalWidth;
  c.height = odd ? img.naturalWidth : img.naturalHeight;
  const ctx = c.getContext("2d");
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((turns * Math.PI) / 2);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return c;
}

// [수업적용] 기본문법 Math.min/max: 자르는 틀 크기·위치 계산
// 틀(자르는 영역) 크기 계산
function frameSize(e) {
  const r = e.ratio === "orig" ? e.src.width / e.src.height : e.ratio;
  return { w: EDIT_W, h: Math.round(EDIT_W / r) };
}

// 사진이 틀을 항상 꽉 채우도록 위치를 제한 (빈 곳이 보이지 않게)
function clampOffset(e) {
  const f = frameSize(e);
  const scale = baseScale(e) * e.zoom;
  const w = e.src.width * scale;
  const h = e.src.height * scale;
  e.x = Math.min(0, Math.max(f.w - w, e.x));
  e.y = Math.min(0, Math.max(f.h - h, e.y));
}

// 확대 1배 = 사진이 틀을 딱 채우는 크기
function baseScale(e) {
  const f = frameSize(e);
  return Math.max(f.w / e.src.width, f.h / e.src.height);
}

// 확대 비율을 바꿀 때 틀 가운데를 기준으로 유지
function setZoom(e, z) {
  const f = frameSize(e);
  const old = baseScale(e) * e.zoom;
  e.zoom = Math.min(4, Math.max(1, z));
  const now = baseScale(e) * e.zoom;
  e.x = f.w / 2 - ((f.w / 2 - e.x) * now) / old;
  e.y = f.h / 2 - ((f.h / 2 - e.y) * now) / old;
  clampOffset(e);
  document.getElementById("edZoom").value = e.zoom;
}

// 처음 위치: 가운데 맞춤
function centerImage(e) {
  const f = frameSize(e);
  const scale = baseScale(e) * e.zoom;
  e.x = (f.w - e.src.width * scale) / 2;
  e.y = (f.h - e.src.height * scale) / 2;
}

// [canvas] 편집 화면 다시 그리기 + 저장될 크기 안내
function drawEditor() {
  const e = editor;
  const f = frameSize(e);
  const cv = document.getElementById("edCanvas");
  cv.width = f.w;
  cv.height = f.h;
  const ctx = cv.getContext("2d");
  const scale = baseScale(e) * e.zoom;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, f.w, f.h);
  ctx.drawImage(e.src, e.x, e.y, e.src.width * scale, e.src.height * scale);
  // 3분할 안내선 (카카오톡 자르기 화면처럼)
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo((f.w * i) / 3, 0);
    ctx.lineTo((f.w * i) / 3, f.h);
    ctx.moveTo(0, (f.h * i) / 3);
    ctx.lineTo(f.w, (f.h * i) / 3);
    ctx.stroke();
  }
  const out = outputSize(e);
  document.getElementById("edInfo").textContent =
    "저장 크기 " + out.w + " × " + out.h + " px";
}

// 저장될 크기: 정해진 가로 크기, 단 원본보다 크게 늘리지는 않음
function outputSize(e) {
  const f = frameSize(e);
  const scale = baseScale(e) * e.zoom;
  const realW = Math.round(f.w / scale); // 잘린 부분의 실제 가로 픽셀
  const w = Math.max(1, Math.min(e.size, realW));
  return { w: w, h: Math.max(1, Math.round((w * f.h) / f.w)) };
}

// [수업적용] 13-1 createElement(button) + 13-2 onclick: 비율 버튼
// 비율 버튼 만들기
function renderRatioButtons(e) {
  const box = document.getElementById("edRatios");
  box.innerHTML = "";
  e.ratios.forEach(function (r) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pixel-btn" + (r === e.ratio ? " active" : "");
    b.textContent = RATIO_NAME[ratioKey(r)] || r;
    b.onclick = function () {
      e.ratio = r;
      e.zoom = 1;
      centerImage(e);
      renderRatioButtons(e);
      document.getElementById("edZoom").value = 1;
      drawEditor();
    };
    box.appendChild(b);
  });
  box.classList.toggle("hidden", e.ratios.length < 2); // 하나뿐이면 숨김
}

// 편집 창 닫기 (성공이면 결과, 취소면 cancel)
function closeEditor(result) {
  const e = editor;
  editor = null;
  document.getElementById("imgEditor").classList.add("hidden");
  document.removeEventListener("keydown", editorKeys);
  if (result) e.resolve(result);
  else e.reject({ cancel: true, message: "취소" });
}

// [수업적용] 13-2 keydown + e.key: Esc 취소, Enter 적용
// [키 이벤트] Esc 취소, Enter 적용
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
        const ratios = (opts && opts.ratios) || [1];
        editor = {
          img: img,
          turns: 0,
          src: rotatedSource(img, 0),
          ratios: ratios,
          ratio: ratios[0],
          zoom: 1,
          x: 0,
          y: 0,
          size: (opts && opts.size) || 640,
          resolve: resolve,
          reject: reject
        };
        centerImage(editor);
        document.getElementById("edTitle").textContent =
          (opts && opts.title) || "사진 편집";
        document.getElementById("edZoom").value = 1;
        renderRatioButtons(editor);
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

  // [수업적용] 13-2 mousedown/mousemove/mouseup + clientX: 사진 끌기
  // [마우스 이벤트] 끌어서 위치 옮기기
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

  // [수업외] touch 이벤트(수업 외): 손가락으로 사진 끌기
  // 휴대폰: 손가락으로 끌기
  cv.addEventListener(
    "touchstart",
    function (ev) {
      if (!editor) return;
      const t = ev.touches[0];
      drag = { x: t.clientX, y: t.clientY, ox: editor.x, oy: editor.y };
    },
    { passive: true }
  );
  cv.addEventListener(
    "touchmove",
    function (ev) {
      if (!drag || !editor) return;
      ev.preventDefault();
      const t = ev.touches[0];
      editor.x = drag.ox + (t.clientX - drag.x);
      editor.y = drag.oy + (t.clientY - drag.y);
      clampOffset(editor);
      drawEditor();
    },
    { passive: false }
  );
  cv.addEventListener("touchend", function () {
    drag = null;
  });

  // [수업적용] 13-2 onwheel + preventDefault: 휠로 확대·축소
  // [마우스 이벤트] 휠로 확대·축소
  cv.onwheel = function (ev) {
    if (!editor) return;
    ev.preventDefault(); // 페이지가 같이 스크롤되지 않게
    setZoom(editor, editor.zoom + (ev.deltaY < 0 ? 0.1 : -0.1));
    drawEditor();
  };

  // [수업적용] 13-2 oninput + this.value: 확대 슬라이더
  // [폼 이벤트] range 슬라이더로 확대
  document.getElementById("edZoom").oninput = function () {
    if (!editor) return;
    setZoom(editor, Number(this.value));
    drawEditor();
  };

  // 오른쪽으로 90° 회전
  document.getElementById("edRotate").onclick = function () {
    if (!editor) return;
    editor.turns = (editor.turns + 1) % 4;
    editor.src = rotatedSource(editor.img, editor.turns);
    editor.zoom = 1;
    document.getElementById("edZoom").value = 1;
    centerImage(editor);
    drawEditor();
  };

  document.getElementById("edCancel").onclick = function () {
    closeEditor(null);
  };
  // [수업적용] 13-2 click + e.target: 바깥 클릭하면 취소
  document.getElementById("imgEditor").addEventListener("click", function (ev) {
    if (ev.target === this) closeEditor(null); // 바깥 어두운 곳 클릭 = 취소
  });

  // 적용: 보이는 틀 그대로 잘라서 정해진 크기의 JPEG 로
  document.getElementById("edApply").onclick = function () {
    const e = editor;
    if (!e) return;
    const f = frameSize(e);
    const out = outputSize(e);
    const k = out.w / f.w; // 편집 화면 → 저장 크기 배율
    const scale = baseScale(e) * e.zoom * k;
    const c = document.createElement("canvas");
    c.width = out.w;
    c.height = out.h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; // 투명 PNG 가 검게 되지 않도록
    ctx.fillRect(0, 0, out.w, out.h);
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
