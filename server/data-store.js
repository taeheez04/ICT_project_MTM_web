// [수업외] Node fs 모듈(수업 외): 글자 데이터를 JSON 파일에 저장
// 글자 데이터 저장소: server/data/content.json 한 파일에 저장
// 멤버(1~3)마다 소개·목표·방명록 글 한 덩어리를 통째로 저장한다.
// (파일이 없으면 null → 웹이 data.js 의 기본값으로 채워서 올림)
const fs = require("fs");
const path = require("path");

function createDataStore(dir, memberIds) {
  const file = path.join(dir, "content.json");
  // 예전 이름(mtmData.json)으로 저장된 파일이 있으면 content.json 으로 옮김
  const legacy = path.join(dir, "mtmData.json");
  try {
    if (!fs.existsSync(file) && fs.existsSync(legacy)) fs.renameSync(legacy, file);
  } catch (e) {}

  // 파일 전체 읽기. 없거나 깨졌으면 빈 객체
  function readAll() {
    try {
      const obj = JSON.parse(fs.readFileSync(file, "utf8"));
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      // 파일이 깨졌으면 덮어쓰기 전에 복사본을 남김 (없는 파일은 그냥 빈 객체)
      if (fs.existsSync(file)) {
        try {
          fs.copyFileSync(file, file + ".bak");
        } catch (e2) {}
      }
      return {};
    }
  }

  // 임시 파일에 쓴 뒤 이름 바꾸기: 쓰는 도중 꺼져도 기존 파일이 안 깨짐
  function writeAll(all) {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(all, null, 2), "utf8");
    fs.renameSync(tmp, file);
  }

  return {
    // 아직 아무것도 저장 안 했으면 null
    all: function () {
      const all = readAll();
      return Object.keys(all).length ? all : null;
    },
    member: function (id) {
      const m = readAll()[id];
      return m === undefined ? null : m;
    },
    // 복구용: 전체를 통째로 교체
    replaceAll: function (all) {
      writeAll(all);
    },
    // 반환: 저장 성공 true / 잘못된 입력 false
    saveMember: function (id, body) {
      if (!memberIds.includes(String(id))) return false;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return false;
      }
      const copy = Object.assign({}, body);
      delete copy.password; // 비밀번호는 저장하지 않음 (웹 코드의 값 사용)
      const all = readAll();
      all[String(id)] = copy;
      writeAll(all);
      return true;
    }
  };
}

module.exports = { createDataStore };
