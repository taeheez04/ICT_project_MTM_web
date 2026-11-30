// [AI] 채팅 메시지 저장·검사 모듈
// socket.io 와 분리해 두어서 서버 없이도 node test-store.js 로 시험 가능

const fs = require("fs");

// 설정(config)을 받아 저장소 객체를 만든다 (팩토리 함수)
function createStore(config) {
  let messages = []; // 전체 메시지 배열
  const lastPost = {}; // 도배 방지: 작성자 키 → 마지막 작성 시각(ms)

  // 서버 시작 시 파일에서 이전 대화 불러오기 (동기: 시작할 때 한 번만)
  function load() {
    try {
      const text = fs.readFileSync(config.DATA_FILE, "utf8");
      messages = JSON.parse(text);
      if (!Array.isArray(messages)) messages = [];
    } catch (e) {
      messages = []; // 파일이 없거나 깨졌으면 빈 대화로 시작
    }
    return messages.length;
  }

  // 변경될 때마다 파일에 저장 (비동기: 채팅 응답을 막지 않기 위해)
  // 쓰는 중에 또 저장 요청이 오면, 끝난 뒤 최신 내용으로 한 번 더 저장
  // (writeFile 을 겹쳐 부르면 늦게 끝난 옛 내용이 덮어쓸 수 있기 때문)
  let writing = false;
  let pending = false;
  function save() {
    if (writing) {
      pending = true;
      return;
    }
    writing = true;
    // data 폴더가 없으면 먼저 만들기
    const path = require("path");
    fs.mkdirSync(path.dirname(config.DATA_FILE), { recursive: true });
    const text = JSON.stringify(messages, null, 2);
    fs.writeFile(config.DATA_FILE, text, function (err) {
      if (err) console.log("저장 실패:", err.message);
      writing = false;
      if (pending) {
        pending = false;
        save();
      }
    });
  }

  // 금칙어를 같은 길이의 * 로 바꾸기
  function filterBadWords(text) {
    let result = text;
    for (const w of config.BAD_WORDS) {
      result = result.split(w).join("*".repeat(w.length));
    }
    return result;
  }

  function nowString() {
    const d = new Date();
    const p = function (n) {
      return String(n).padStart(2, "0");
    };
    return (
      d.getFullYear() +
      "-" +
      p(d.getMonth() + 1) +
      "-" +
      p(d.getDate()) +
      " " +
      p(d.getHours()) +
      ":" +
      p(d.getMinutes())
    );
  }

  // 방의 최근 메시지 (입장할 때 보내 줄 기록)
  function history(room) {
    return messages
      .filter(function (m) {
        return m.room === room;
      })
      .slice(-config.HISTORY_LIMIT);
  }

  // 새 메시지 검사 + 추가
  // 성공: { ok: true, message }, 실패: { ok: false, error }
  function add(input, authorKey, isOwner, now) {
    now = now || Date.now();
    const room = String(input.room);
    const nickname = String(input.nickname || "").trim();
    const text = String(input.text || "").trim();

    if (!config.ROOMS.includes(room)) {
      return { ok: false, error: "없는 방입니다." };
    }
    // 닉네임 필수 (당사자는 멤버 이름이 자동으로 들어감)
    if (!isOwner && nickname === "") {
      return { ok: false, error: "닉네임을 입력해야 채팅할 수 있어요." };
    }
    // 1) 빈 글 금지
    if (text === "") {
      return { ok: false, error: "내용을 입력해 주세요." };
    }
    if (text.length > config.MAX_LENGTH) {
      return {
        ok: false,
        error: config.MAX_LENGTH + "자까지 쓸 수 있어요."
      };
    }
    // 2) 도배 방지 (당사자는 답장을 빨리 달 수 있게 제외)
    const last = lastPost[authorKey] || 0;
    const waitMs = config.COOLDOWN_SEC * 1000 - (now - last);
    if (!isOwner && waitMs > 0) {
      return {
        ok: false,
        error: "도배 방지: " + Math.ceil(waitMs / 1000) + "초 뒤에 써 주세요."
      };
    }
    // 대댓글: 같은 방에 있는 메시지에만 답할 수 있음
    let replyTo = null;
    if (input.replyTo) {
      const target = messages.find(function (m) {
        return m.id === input.replyTo && m.room === room;
      });
      if (target) replyTo = { id: target.id, nickname: target.nickname };
    }

    const message = {
      id: "m" + now + Math.floor(Math.random() * 1000),
      room: room,
      // 3) 금칙어 필터 (닉네임·내용 모두)
      nickname: filterBadWords(nickname.slice(0, config.MAX_NICKNAME)),
      text: filterBadWords(text),
      isOwner: Boolean(isOwner),
      replyTo: replyTo,
      hidden: false,
      createdAt: nowString()
    };
    messages.push(message);
    lastPost[authorKey] = now;
    save();
    return { ok: true, message: message };
  }

  // 4) 숨김 처리 (당사자만) - 숨김/보이기 토글
  function toggleHidden(id, room) {
    const m = messages.find(function (x) {
      return x.id === id && x.room === room;
    });
    if (!m) return null;
    m.hidden = !m.hidden;
    save();
    return m;
  }

  // 당사자 비밀번호 확인
  function checkOwner(room, password) {
    return config.OWNER_PASSWORDS[room] === String(password);
  }

  return {
    load: load,
    history: history,
    add: add,
    toggleHidden: toggleHidden,
    checkOwner: checkOwner,
    filterBadWords: filterBadWords
  };
}

module.exports = { createStore: createStore };
