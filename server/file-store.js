// [수업외] Node fs·crypto(수업 외): 사진·음악 파일 저장/삭제
// [AI] 업로드 파일 저장소: uploads/<멤버번호>/<파일이름>
// 파일 정보(목록)는 따로 DB 없이 폴더를 읽어서 만든다.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const AUDIO_EXT = [".mp3", ".m4a", ".wav", ".ogg"];
const SAFE_NAME = /^[\w.-]+$/; // ../ 같은 경로 공격을 막기 위한 파일명 규칙

function createFileStore(config) {
  function dirOf(member) {
    return path.join(config.UPLOAD_DIR, member);
  }

  function validMember(member) {
    return config.MEMBERS.includes(String(member));
  }

  // 파일 1개 정보
  function info(member, name) {
    const stat = fs.statSync(path.join(dirOf(member), name));
    const ext = path.extname(name).toLowerCase();
    return {
      member: String(member),
      name: name,
      url: "/uploads/" + member + "/" + name,
      kind: AUDIO_EXT.includes(ext) ? "audio" : "image",
      size: stat.size,
      uploadedAt: stat.mtime.toISOString()
    };
  }

  // 목록: kind 가 있으면 그 종류만 (배열 filter)
  function list(member, kind) {
    if (!validMember(member)) return [];
    const dir = dirOf(member);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter(function (name) {
        return SAFE_NAME.test(name) && !name.startsWith(".");
      })
      .map(function (name) {
        return info(member, name);
      })
      .filter(function (f) {
        return !kind || f.kind === kind;
      })
      .sort(function (a, b) {
        return b.uploadedAt.localeCompare(a.uploadedAt); // 최신순
      });
  }

  // [수업적용] 10장 배열 find(): 이름으로 파일 찾기
  // 파일 1개 찾기 (배열 find, 없으면 undefined)
  function find(member, name) {
    return list(member).find(function (f) {
      return f.name === name;
    });
  }

  // 저장: 검사 → 새 이름 → 쓰기. 실패하면 { error } 를 돌려줌
  function save(member, mime, buffer) {
    if (!validMember(member)) return { error: "멤버 번호가 올바르지 않아요." };
    const ext = config.TYPES[mime];
    if (!ext)
      return { error: "사진(jpg·png·gif·webp)이나 음악만 올릴 수 있어요." };
    if (!buffer || !buffer.length) return { error: "빈 파일이에요." };
    if (buffer.length > config.MAX_MB * 1024 * 1024) {
      return { error: config.MAX_MB + "MB 이하의 파일만 올릴 수 있어요." };
    }
    // 같은 이름이 겹치지 않도록 시각 + 무작위 문자
    const name = Date.now() + "-" + crypto.randomBytes(4).toString("hex") + ext;
    fs.mkdirSync(dirOf(member), { recursive: true });
    fs.writeFileSync(path.join(dirOf(member), name), buffer);
    return { file: info(member, name) };
  }

  // 삭제: 있으면 true, 없으면 false
  function remove(member, name) {
    if (!validMember(member) || !SAFE_NAME.test(String(name))) return false;
    const file = path.join(dirOf(member), name);
    if (!fs.existsSync(file)) return false;
    fs.unlinkSync(file);
    return true;
  }

  return { list, find, save, remove };
}

module.exports = { createFileStore };
