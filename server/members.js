// [수업외] Node fs·vm(수업 외): data.js 에서 비밀번호 읽기
// [AI] 멤버 비밀번호·이름: 웹의 common/data.js 를 그대로 읽어서 사용
// (비밀번호를 두 군데에 따로 적지 않기 위해 vm 으로 data.js 실행)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadMembers(root) {
  const file = path.join(root, "common", "data.js");
  // data.js 는 브라우저용이라 window 가 필요 → 빈 객체를 넣어 줌
  // (location 이 없으니 서버 저장 동기화는 꺼진 상태로 실행됨)
  const ctx = { window: {} };
  try {
    vm.runInNewContext(
      fs.readFileSync(file, "utf8") + "\nthis.__m = initialMembersData; this.__master = MASTER_PASSWORD;",
      ctx
    );
    return { members: ctx.__m, master: ctx.__master };
  } catch (e) {
    console.warn("data.js 를 읽지 못했어요:", e.message);
    return { members: {}, master: undefined };
  }
}

function createMembers(root) {
  const loaded = loadMembers(root);
  const members = loaded.members;
  return {
    // [수업적용] 기본문법 객체·조건식: 멤버/마스터 비밀번호 확인
    // 페이지 주인 확인: 멤버 비밀번호 또는 마스터 비밀번호(0000, 모든 권한)
    checkOwner: function (id, password) {
      const m = members[id];
      if (!m || !password) return false;
      const pw = String(password);
      return (
        m.password === pw || (Boolean(loaded.master) && loaded.master === pw)
      );
    },
    name: function (id) {
      return members[id] ? members[id].name : "멤버 " + id;
    }
  };
}

module.exports = { createMembers };
