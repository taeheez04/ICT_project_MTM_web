// 서버 백업·복구: 글자는 data/content.json, 사진·음악은 uploads/ 폴더
// - 백업 = zip 1개 안에 data/content.json + uploads/<멤버>/<파일> 을 함께 담음
// - content.json 에는 파일 내용이 아니라 "/uploads/1/파일명" 경로만 들어감
// - 복구 = content.json 이 가리키는 파일이 zip 의 uploads/ 에 전부 있어야 진행
// 외부 라이브러리 없이 zlib 만 쓰는 간단한 zip 읽기·쓰기 (수업 외)
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const NAME_RE = /^[\w.-]+$/;
const URL_RE = /^\/uploads\/([1-9])\/([\w.-]+)$/;

// ---------- crc32 ----------
const TABLE = (function () {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---------- zip 쓰기 (사진·mp3 는 이미 압축돼 있어 저장만 함) ----------
function makeZip(entries) {
  // entries: [{ name, data(Buffer) }]
  const parts = [];
  const central = [];
  let offset = 0;
  entries.forEach(function (e) {
    const name = Buffer.from(e.name, "utf8");
    const crc = crc32(e.data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x0800, 6); // UTF-8 이름
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(e.data.length, 18);
    h.writeUInt32LE(e.data.length, 22);
    h.writeUInt16LE(name.length, 26);
    parts.push(h, name, e.data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(e.data.length, 20);
    c.writeUInt32LE(e.data.length, 24);
    c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + e.data.length;
  });
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat(parts.concat([cd, end]));
}

// ---------- zip 읽기 (저장·deflate 방식) ----------
function readZip(buf, maxTotal) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip 파일이 아니에요.");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map();
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("zip 이 깨졌어요.");
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nlen);
    p += 46 + nlen + elen + clen;
    if (name.endsWith("/")) continue; // 폴더 항목
    total += usize;
    if (total > maxTotal) throw new Error("백업 파일이 너무 커요.");
    const ds = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    const raw = buf.subarray(ds, ds + csize);
    let data;
    if (method === 0) data = Buffer.from(raw);
    else if (method === 8) data = zlib.inflateRawSync(raw, { maxOutputLength: usize + 1 });
    else throw new Error("지원하지 않는 zip 압축 방식이에요.");
    if (data.length !== usize || crc32(data) !== crc) {
      throw new Error("zip 안의 파일이 깨졌어요: " + name);
    }
    out.set(name.replace(/\\/g, "/"), data);
  }
  return out;
}

// JSON 안의 모든 글자 값에서 /uploads/… 경로 모으기
function collectPaths(value, found) {
  if (typeof value === "string") {
    if (value.startsWith("/uploads/")) found.add(value);
  } else if (Array.isArray(value)) {
    value.forEach(function (v) {
      collectPaths(v, found);
    });
  } else if (value && typeof value === "object") {
    Object.keys(value).forEach(function (k) {
      collectPaths(value[k], found);
    });
  }
  return found;
}

// 멤버 내보내기에서 빼는 항목 (방명록·비밀번호·id), 관리자 화면의 SKIP_KEYS 와 같음
const MEMBER_SKIP = ["id", "password", "guestbook"];

function createBackup(config, dataStore, fileStore) {
  // 백업 만들기: content.json + 그 JSON 이 가리키는 파일
  // member 가 있으면 그 멤버 1명(방명록 제외), 없으면 전체(방명록 포함)
  function build(member) {
    const all = dataStore.all() || {};
    let content = all;
    if (member) {
      const m = Object.assign({}, all[member] || {});
      MEMBER_SKIP.forEach(function (k) {
        delete m[k];
      });
      content = {};
      content[member] = m;
    }
    const entries = [
      {
        name: "data/content.json",
        data: Buffer.from(JSON.stringify(content, null, 2), "utf8")
      }
    ];
    const ids = member ? [member] : config.MEMBERS;
    const refs = collectPaths(content, new Set());
    ids.forEach(function (m) {
      fileStore.list(m).forEach(function (f) {
        // 전체 백업은 폴더의 파일 전부, 멤버 백업은 JSON 이 가리키는 파일만
        if (member && !refs.has(f.url)) return;
        entries.push({
          name: "uploads/" + m + "/" + f.name,
          data: fs.readFileSync(path.join(config.UPLOAD_DIR, m, f.name))
        });
      });
    });
    return makeZip(entries);
  }

  // 복구: 검사를 모두 통과해야만 서버 파일을 바꿈. 실패하면 { error }
  // member 가 있으면 그 멤버 1명만 허용 (전체 백업 zip 은 거절)
  function restore(zipBuf, member) {
    let files;
    try {
      files = readZip(zipBuf, 500 * 1024 * 1024);
    } catch (e) {
      return { error: e.message };
    }
    const json = files.get("data/content.json");
    if (!json) return { error: "백업에 data/content.json 이 없어요." };
    let content;
    try {
      content = JSON.parse(json.toString("utf8"));
    } catch (e) {
      return { error: "content.json 을 읽을 수 없어요." };
    }
    if (!content || typeof content !== "object" || Array.isArray(content)) {
      return { error: "content.json 형식이 올바르지 않아요." };
    }
    const keys = Object.keys(content);
    if (!keys.length || keys.some((k) => !config.MEMBERS.includes(k))) {
      return { error: "content.json 의 멤버 번호가 올바르지 않아요." };
    }
    if (member && (keys.length !== 1 || keys[0] !== member)) {
      return { error: "이 멤버의 백업 파일이 아니에요. (멤버 " + member + " 만 가능)" };
    }
    // 업로드 파일 모으기 (안전한 이름만)
    const uploads = new Map();
    for (const [name, data] of files) {
      if (!name.startsWith("uploads/")) continue;
      const parts = name.split("/");
      if (
        parts.length !== 3 ||
        !keys.includes(parts[1]) ||
        !NAME_RE.test(parts[2]) ||
        parts[2].startsWith(".")
      ) {
        return { error: "uploads 안에 올바르지 않은 파일이 있어요: " + name };
      }
      uploads.set(parts[1] + "/" + parts[2], data);
    }
    // JSON 이 가리키는 파일이 모두 있어야 함
    const missing = [];
    collectPaths(content, new Set()).forEach(function (u) {
      const m = URL_RE.exec(u);
      if (!m || !uploads.has(m[1] + "/" + m[2])) missing.push(u);
    });
    if (missing.length) {
      return {
        error:
          "content.json 이 가리키는 파일이 uploads 에 없어요: " +
          missing.slice(0, 5).join(", ") +
          (missing.length > 5 ? " 외 " + (missing.length - 5) + "개" : "")
      };
    }
    // 통과 → 새 uploads 를 임시 폴더에 만들고 교체
    const tmp = config.UPLOAD_DIR + ".restore-" + Date.now();
    fs.mkdirSync(tmp, { recursive: true });
    for (const [key, data] of uploads) {
      const [m, name] = key.split("/");
      fs.mkdirSync(path.join(tmp, m), { recursive: true });
      fs.writeFileSync(path.join(tmp, m, name), data);
    }
    keys.forEach(function (m) {
      const dir = path.join(config.UPLOAD_DIR, m);
      fs.rmSync(dir, { recursive: true, force: true });
      if (fs.existsSync(path.join(tmp, m))) {
        fs.mkdirSync(config.UPLOAD_DIR, { recursive: true });
        fs.renameSync(path.join(tmp, m), dir);
      }
    });
    fs.rmSync(tmp, { recursive: true, force: true });
    // 글자: 백업에 없는 항목(방명록 등)은 현재 값을 유지
    const next = Object.assign({}, dataStore.all() || {});
    keys.forEach(function (m) {
      const merged = Object.assign({}, next[m] || {}, content[m]);
      delete merged.password;
      next[m] = merged;
    });
    dataStore.replaceAll(next);
    return { ok: true, members: keys.length, files: uploads.size };
  }

  return { build, restore };
}

module.exports = { createBackup, makeZip, readZip, collectPaths };
