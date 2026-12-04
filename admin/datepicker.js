// [수업확장] jQuery자료 new Date() + 정규식(수업 외): 날짜 쪼개기
// ===== 작은 달력: 년 / 월 / 일을 따로 고르는 날짜 선택기 =====
// createDatePicker("2026-12-20", function (value) { ... }) → DOM 요소
function createDatePicker(initial, onChange) {
  const pad = function (n) {
    return String(n).padStart(2, "0");
  };
  const parse = function (s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
  };
  const today = new Date();
  let value = parse(initial) ? initial : "";
  let view = parse(value) || {
    y: today.getFullYear(),
    m: today.getMonth() + 1,
    d: 0
  };

  // [수업적용] 13-1 createElement/appendChild: 달력 버튼·팝업 틀
  const wrap = document.createElement("div");
  wrap.className = "dp";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pixel-btn dp-btn";
  const pop = document.createElement("div");
  pop.className = "pixel-box dp-pop hidden";
  wrap.appendChild(btn);
  wrap.appendChild(pop);

  function label() {
    btn.textContent = "📅 " + (value || "날짜 선택");
  }

  // [수업적용] jQuery자료 new Date(): 그 달의 날짜 수
  function daysIn(y, m) {
    return new Date(y, m, 0).getDate();
  }

  // [수업적용] 13-1 createElement/new Option + 13-2 onchange/onclick: 달력
  function build() {
    pop.innerHTML = "";
    const head = document.createElement("div");
    head.className = "dp-head";

    const ySel = document.createElement("select");
    ySel.setAttribute("aria-label", "년");
    for (let y = today.getFullYear() - 5; y <= today.getFullYear() + 20; y++) {
      const o = new Option(y + "년", y);
      if (y === view.y) o.selected = true;
      ySel.add(o);
    }
    if (
      !Array.from(ySel.options).some(function (o) {
        return +o.value === view.y;
      })
    ) {
      const o = new Option(view.y + "년", view.y);
      o.selected = true;
      ySel.add(o);
    }
    const mSel = document.createElement("select");
    mSel.setAttribute("aria-label", "월");
    for (let m = 1; m <= 12; m++) {
      const o = new Option(m + "월", m);
      if (m === view.m) o.selected = true;
      mSel.add(o);
    }
    ySel.onchange = function () {
      view.y = +this.value;
      build();
    };
    mSel.onchange = function () {
      view.m = +this.value;
      build();
    };
    head.appendChild(ySel);
    head.appendChild(mSel);
    pop.appendChild(head);

    const grid = document.createElement("div");
    grid.className = "dp-grid";
    ["일", "월", "화", "수", "목", "금", "토"].forEach(function (w) {
      const c = document.createElement("span");
      c.className = "dp-dow";
      c.textContent = w;
      grid.appendChild(c);
    });
    const first = new Date(view.y, view.m - 1, 1).getDay();
    for (let i = 0; i < first; i++)
      grid.appendChild(document.createElement("span"));
    const sel = parse(value);
    for (let d = 1; d <= daysIn(view.y, view.m); d++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dp-day";
      b.textContent = d;
      if (sel && sel.y === view.y && sel.m === view.m && sel.d === d)
        b.classList.add("sel");
      if (
        today.getFullYear() === view.y &&
        today.getMonth() + 1 === view.m &&
        today.getDate() === d
      )
        b.classList.add("today");
      b.onclick = function () {
        value = view.y + "-" + pad(view.m) + "-" + pad(d);
        label();
        pop.classList.add("hidden");
        onChange(value);
      };
      grid.appendChild(b);
    }
    pop.appendChild(grid);
  }

  // [수업확장] 13-2 onclick + stopPropagation, 열고 닫기는 classList(수업 외)
  btn.onclick = function (e) {
    e.stopPropagation();
    const open = pop.classList.contains("hidden");
    document.querySelectorAll(".dp-pop").forEach(function (p) {
      p.classList.add("hidden");
    });
    if (open) {
      view = parse(value) || view;
      build();
      pop.classList.remove("hidden");
    }
  };
  // [수업적용] 13-2 stopPropagation: 팝업 안 클릭이 밖으로 안 번지게
  pop.onclick = function (e) {
    e.stopPropagation();
  };
  label();
  return wrap;
}
// [수업확장] 13-2 document click + classList(수업 외): 바깥 누르면 닫기
document.addEventListener("click", function () {
  document.querySelectorAll(".dp-pop").forEach(function (p) {
    p.classList.add("hidden");
  });
});
// [수업적용] 13-2 keydown + e.key: Esc 로 달력 닫기
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape")
    document.querySelectorAll(".dp-pop").forEach(function (p) {
      p.classList.add("hidden");
    });
});
