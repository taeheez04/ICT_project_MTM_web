// [수업외] Node fs·vm(수업 외): data.js 에서 비밀번호 읽기
// 멤버 비밀번호·이름: 웹의 common/data.js 를 그대로 읽어서 사용
// (비밀번호를 두 군데에 따로 적지 않기 위해 vm 으로 data.js 실행)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadMembers(root) {
  const file = path.join(root, "common", "data.js");
  // data.js 는 브라우저용이라 window·location·fetch 가 필요 → 흉내 낸 값을 넣어 줌
  // (fetch 는 아무 일도 하지 않으므로, data.js 맨 아래의 서버 동기화는 여기서 끝나지 않음)
  const ctx = {
    window: {},
    location: { origin: "", protocol: "http:", port: "" },
    fetch: function () {
      return new Promise(function () {});
    }
  };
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
    // 기본문법 객체·조건식: 멤버/마스터 비밀번호 확인
    // 페이지 주인 확인: 멤버 비밀번호 또는 마스터 비밀번호(0000, 모든 권한)
    checkOwner: function (id, password) {
      const m = members[id];
      if (!m || !password) return false;
      const pw = String(password);
      return (
        m.password === pw || (Boolean(loaded.master) && loaded.master === pw)
      );
    },
    // 그 멤버 본인 비밀번호만 확인 (마스터 비밀번호는 통과 못 함, 백업·복구용)
    checkSelf: function (id, password) {
      const m = members[id];
      return Boolean(m && password) && m.password === String(password);
    },
    // 마스터 비밀번호만 확인 (백업·복구용)
    checkMaster: function (password) {
      return Boolean(loaded.master) && loaded.master === String(password || "");
    },
    name: function (id) {
      return members[id] ? members[id].name : "멤버 " + id;
    }
  };
}

module.exports = { createMembers };
