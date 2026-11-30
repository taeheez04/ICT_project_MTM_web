// ===== 발표용 대시보드: 통계 + BOM(navigator/screen) =====
const data = loadData();

function renderStats() {
  let bars = "", stats = "";
  for (const id of ["1", "2", "3"]) {
    const m = data[id];
    const done = m.goals.filter(function (g) { return g.checked; }).length;
    const pct = m.goals.length ? Math.round((done / m.goals.length) * 100) : 0;
    bars +=
      '<div class="bar-row"><p>' + escapeHTML(m.name) + " · " + pct + "%</p>" +
      '<div class="exp-bar"><div class="exp-fill" style="width:' + pct + "%;background:" + m.color + '"></div></div></div>';

    const total = m.guestbook.length;
    const hidden = m.guestbook.filter(function (c) { return c.isHidden; }).length;
    const replied = m.guestbook.filter(function (c) { return c.replies.length > 0; }).length;
    stats += "<p>" + escapeHTML(m.name) + ": 방명록 " + total + "개 · 답글률 " +
      (total ? Math.round((replied / total) * 100) : 0) + "% · 숨김 " + hidden + "개</p>";
  }
  document.getElementById("expBars").innerHTML = bars;
  document.getElementById("talkStats").innerHTML = stats;
}

// [BOM] navigator / screen 정보 실시간 출력
function renderSysInfo() {
  document.getElementById("sysInfo").textContent =
    "> userAgent : " + navigator.userAgent + "\n" +
    "> language  : " + navigator.language + "\n" +
    "> online    : " + (navigator.onLine ? "ONLINE" : "OFFLINE") + "\n" +
    "> screen    : " + screen.width + " x " + screen.height + "\n" +
    "> colorDepth: " + screen.colorDepth + "bit\n" +
    "> window    : " + window.innerWidth + " x " + window.innerHeight + "\n" +
    "> time      : " + new Date().toLocaleTimeString();
}

renderStats();
renderSysInfo();
setInterval(renderSysInfo, 1000);
window.addEventListener("resize", renderSysInfo);
