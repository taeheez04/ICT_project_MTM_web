// [AI] 멤버 비밀번호·이름: 웹의 common/data.js 를 그대로 읽어서 사용
// (비밀번호를 두 군데에 따로 적지 않기 위해 vm 으로 data.js 실행)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadMembers(root) {
  const file = path.join(root, "common", "data.js");
  // data.js 는 브라우저용이라 window 가 필요 → 빈 객체를 넣어 줌
  // (MTM_DB_URL 이 없으니 Firebase 동기화는 꺼진 상태로 실행됨)
  const ctx = { window: {} };
  try {
    vm.runInNewContext(
      fs.readFileSync(file, "utf8") + "\nthis.__m = initialMembersData;",
      ctx
    );
    return ctx.__m;
  } catch (e) {
    console.warn("data.js 를 읽지 못했어요:", e.message);
    return {};
  }
}

function createMembers(root) {
  const members = loadMembers(root);
  return {
    // 페이지 주인 확인: 마스터 비밀번호(0000)는 일부러 인정하지 않음
    checkOwner: function (id, password) {
      const m = members[id];
      return Boolean(m && password && m.password === String(password));
    },
    name: function (id) {
      return members[id] ? members[id].name : "멤버 " + id;
    }
  };
}

module.exports = { createMembers };
