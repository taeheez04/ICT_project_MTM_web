// ===== 팀원 3명 초기 데이터 + LocalStorage 유틸 =====
// 내용은 모두 임시(placeholder)입니다. 각자 실제 내용으로 바꿔주세요.

function makeMember(id, name, intro, color, extra) {
  const member = {
    id: id,
    name: name,
    oneLineIntro: intro,
    color: color,
    avatar: "",
    // [AI] 후기 쓰러 온 방문자에게 보이는 인사 문구 (관리자에서 수정, 비면 기본 문구)
    greeting: "",
    password: String(id).repeat(4), // 1111, 2222, 3333
    contact: {
      phone: "010-0000-000" + id,
      email: "member" + id + "@example.com",
      github: "https://github.com/",
      instagram: "https://instagram.com/"
    },
    story: [
      {
        stage: "초등학교",
        year: "2010",
        title: "모험의 시작",
        desc: "초등학교 시절 이야기를 적어주세요."
      },
      {
        stage: "중학교",
        year: "2016",
        title: "첫 번째 퀘스트",
        desc: "중학교 시절 이야기를 적어주세요."
      },
      {
        stage: "고등학교",
        year: "2019",
        title: "레벨 업 준비",
        desc: "고등학교 시절 이야기를 적어주세요."
      },
      {
        stage: "입대 전",
        year: "2022",
        title: "세이브 포인트",
        desc: "입대 전 이야기를 적어주세요."
      },
      {
        stage: "현재 (LV UP!)",
        year: "2026",
        title: "지금의 나",
        desc: "현재 이야기를 적어주세요."
      }
    ],
    favorites: {
      food: [
        { title: "음식 1", desc: "좋아하는 음식 설명", img: "" },
        { title: "음식 2", desc: "좋아하는 음식 설명", img: "" }
      ],
      music: [
        { title: "음악 1", desc: "좋아하는 음악 설명", img: "" },
        { title: "음악 2", desc: "좋아하는 음악 설명", img: "" }
      ],
      hobby: [
        { title: "취미 1", desc: "좋아하는 취미 설명", img: "" },
        { title: "취미 2", desc: "좋아하는 취미 설명", img: "" }
      ]
    },
    deep: [
      {
        frontTitle: "MBTI",
        frontText: "????",
        backTitle: "혈액형",
        backText: "?형"
      },
      {
        frontTitle: "강점",
        frontText: "강점을 적어주세요",
        backTitle: "단점",
        backText: "단점을 적어주세요"
      },
      {
        frontTitle: "고난",
        frontText: "힘들었던 기억",
        backTitle: "행복한 기억",
        backText: "행복했던 기억"
      },
      {
        frontTitle: "내가 보는 나",
        frontText: "...",
        backTitle: "남이 보는 나",
        backText: "..."
      }
    ],
    goals: [
      {
        id: "g1",
        term: "단기",
        text: "ICT 기말 과제 A+ 받기",
        targetDate: "2026-12-20",
        checked: true
      },
      {
        id: "g2",
        term: "중기",
        text: "정보처리기사 취득",
        targetDate: "2027-06-01",
        checked: false
      },
      {
        id: "g3",
        term: "장기",
        text: "원하는 IT 기업 취업",
        targetDate: "2028-12-31",
        checked: false
      }
    ],
    futureVision: {
      businessCard: {
        job: "Senior Software Engineer",
        location: "Seoul / Pangyo",
        routine: "07:00 기상 → 09:00 출근 → 18:00 운동",
        letterToSelf: "10년 전 나에게 보내는 편지 내용..."
      }
    },
    guestbook: [
      {
        id: "c1",
        nickname: "Guest1",
        content: "웹사이트 게임 같아서 너무 재밌어요!",
        createdAt: "2026-11-29 12:00",
        isHidden: false,
        replies: [
          {
            author: name,
            content: "방문해 주셔서 감사합니다!",
            createdAt: "2026-11-29 12:05"
          }
        ]
      }
    ]
  };
  // [AI] 멤버별 기본값(사진·연락처·스토리)은 extra 로 덮어씀
  if (extra) {
    if (extra.avatar) member.avatar = extra.avatar;
    if (extra.contact) Object.assign(member.contact, extra.contact);
    if (extra.story) member.story = extra.story;
    if (extra.favorites) member.favorites = extra.favorites;
  }
  return member;
}

const initialMembersData = {
  1: makeMember(
    1,
    "김태희",
    "한 줄 자기소개를 적어주세요.",
    "#ef7d57"
  ),
  2: makeMember(
    2,
    "최민준",
    "최민준입니다.",
    "#41a6f6",
    {
      // [AI] 프로필 사진: 저장소 안 파일. 관리자에서 '사진 지우기'로 삭제 가능
      avatar: "../common/assets/choi-minjun.jpg",
      contact: {
        phone: "010-2835-4003",
        email: "choeminjun90@gmail.com",
        github: "https://github.com/choi20233081"
      },
      story: [
        {
          stage: "초등학교",
          year: "2017",
          title: "초등학교 생기부",
          desc: "밝고 긍정적인 성품과 바른 예의를 바탕으로 학급 규칙을 철저히 준수하며, 깊은 배려심과 책임감으로 친구들 사이에서 두터운 신뢰를 얻는 모범적인 학생입니다. 높은 학업 열정과 성실한 태도로 수업과 토의·발표 활동에 적극 참여하여 꾸준한 성장을 이루어 왔습니다. 또한 뛰어난 운동신경과 신체 표현력을 갖추어 체육을 비롯한 예체능 및 봉사활동에도 능동적으로 참여하며 다방면에서 고른 역량을 보여줍니다."
        },
        {
          stage: "중학교",
          year: "2020",
          title: "중학교 생기부",
          desc: "단정한 품행과 바른 예의를 바탕으로 학교생활에 성실히 임하며, 밝고 친화력 있는 성격으로 급우들과 원만하게 어울리며 높은 인기를 얻는 모범적인 학생입니다. 자신의 학습 습관을 객관적으로 파악해 효과적인 계획을 세우고 실천하는 자기주도성을 갖추었으며, 진학과 학업에 대한 열의가 높아 지속적인 성장이 기대됩니다. 특히 모바일 게임과 프로그래밍 분야에 깊은 관심과 우수한 재능을 보여 또래들 사이에서도 두각을 나타냅니다."
        },
        {
          stage: "고등학교",
          year: "2023",
          title: "고등학교 생기부",
          desc: "밝고 긍정적인 성품과 바른 예의를 갖추었으며, 철저한 규칙 준수와 깊은 배려심으로 주변과 원만하게 어울릴 뿐 아니라 학급 정보도우미와 분리수거 등 맡은 역할을 책임감 있게 수행하는 성실한 학생입니다. 높은 학업 열의를 바탕으로 취약 과목의 원인을 분석해 반복 학습하고, 방학 중 정독실 활용과 체계적인 계획 실천을 통해 자기주도적인 학업 성장을 이루어 왔습니다. 특히 컴퓨터 공학 분야에 대한 뚜렷한 진로 의지를 가지고 꾸준한 독학과 진로 탐색 활동에 매진하는 한편, 감사노트 작성과 아침 스포츠클럽 활동으로 바른 인성과 협동심까지 고루 함양했습니다."
        },
        {
          stage: "군입대",
          year: "2024",
          title: "해군 20개월 복무",
          desc: "해군기초군사교육단 -> 후반기 교육 -> 문무대왕함 승조 -> 해군사관학교 근무지원대대 전역"
        },
        {
          stage: "현재",
          year: "2026",
          title: "정신차리고 현생살기",
          desc: "현재 2학년 복학 후, 살아남은 동기들과 앞으로 취업을 어떻게 할지 고민의 늪에 빠짐"
        }
      ],
      // [AI] 사진·음원은 저장소 안 파일 (common/assets). 관리자 '자료 빼기'로 뺄 수 있음
      favorites: {
        food: [
          {
            title: "김치찌개",
            desc: "엄마가 가장 많이해준 음식",
            img: "../common/assets/kimchi-jjigae.jpg"
          },
          {
            title: "부산 밀면",
            desc: "솔직히 겨울에도 있다면 먹을 수 있음",
            img: "../common/assets/milmyeon.jpg"
          }
        ],
        music: [
          {
            title: "그대라는 사치",
            desc: "발라드 중에서 가장 많이 들은 곡",
            img: "",
            audio: "../common/assets/geudaeraneun-sachi.mp3"
          },
          {
            title: "갈매기의 꿈",
            desc: "랩 노래 중에서 밝아서 좋은 곡",
            img: "",
            audio: "../common/assets/wing-wing.mp3"
          }
        ],
        hobby: [
          { title: "취미 1", desc: "좋아하는 취미 설명", img: "" },
          { title: "취미 2", desc: "좋아하는 취미 설명", img: "" }
        ]
      }
    }
  ),
  3: makeMember(
    3,
    "최명준",
    "한 줄 자기소개를 적어주세요.",
    "#a7f070"
  )
};

const MASTER_PASSWORD = "0000";
const STORAGE_KEY = "mtmData";

// ===== 저장소: localStorage(캐시) + MTM 서버(server/data/mtmData.json) =====
// [AI] 웹을 서버 주소(http://localhost:5000)로 열면 서버에 저장·공유하고,
// 파일(file://)로 열면 이 브라우저에만 저장한다.
// server/members.js 가 이 파일을 vm 으로 읽을 때는 location 이 없어 꺼짐
const REMOTE_ON =
  typeof location !== "undefined" &&
  /^https?:$/.test(location.protocol) &&
  location.port === "5000"; // MTM 서버 주소일 때만 (common/server.js 와 같은 기준)
const REMOTE_BASE = REMOTE_ON ? location.origin + "/api/data" : "";
let syncedSnapshot = {}; // 서버와 마지막으로 맞춘 멤버별 JSON
let syncDone = false; // 첫 동기화가 끝났는지
let seeding = false; // 서버가 비어 있어 처음 채우는 중

// 키 순서와 상관없이 같은 내용이면 같은 문자열
function stableStringify(v) {
  if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
  if (v && typeof v === "object") {
    return (
      "{" +
      Object.keys(v)
        .sort()
        .map(function (k) {
          return JSON.stringify(k) + ":" + stableStringify(v[k]);
        })
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(v);
}

// 저장된 값에 빠진 항목이 있어도 기본 구조를 복원 (기본값은 위 makeMember)
function normalizeMember(m, id) {
  const base = initialMembersData[id];
  const out = Object.assign({}, base, m);
  out.contact = Object.assign({}, base.contact, m.contact || {});
  ["story", "deep", "goals", "guestbook"].forEach(function (k) {
    out[k] = Array.isArray(m[k])
      ? m[k].filter(Boolean)
      : m[k] === undefined
        ? base[k]
        : [];
  });
  out.favorites = {};
  ["food", "music", "hobby"].forEach(function (c) {
    const list = m.favorites && m.favorites[c];
    out.favorites[c] = Array.isArray(list)
      ? list.filter(Boolean)
      : m.favorites
        ? []
        : base.favorites[c];
  });
  // [AI] 저장된 항목에 사진·음원이 비어 있으면 같은 제목의 기본 자료로 채움
  // (관리자가 '자료 빼기'로 일부러 뺀 항목은 noDefault 표시로 제외)
  ["food", "music", "hobby"].forEach(function (c) {
    out.favorites[c].forEach(function (f) {
      if (f.noDefault) return;
      const d = base.favorites[c].find(function (b) {
        return b.title === f.title;
      });
      if (!d) return;
      if (!f.img && d.img) f.img = d.img;
      if (!f.audio && d.audio) f.audio = d.audio;
    });
  });
  out.guestbook.forEach(function (c) {
    c.replies = Array.isArray(c.replies) ? c.replies.filter(Boolean) : [];
    // [AI] 후기 승인: "pending"(대기)만 따로 표시, 예전 글은 승인된 것으로
    c.status = c.status === "pending" ? "pending" : "approved";
  });
  // [AI] 사진이 비어 있어도 관리자가 일부러 지운 게 아니면(avatarRemoved) 기본 사진 사용
  out.avatarRemoved = !!m.avatarRemoved;
  out.avatar = m.avatar || (m.avatarRemoved ? "" : base.avatar || "");
  out.password = base.password; // 비밀번호는 서버에 저장하지 않고 항상 코드의 값을 사용
  out.futureVision = m.futureVision || base.futureVision;
  return out;
}
function normalizeAll(d) {
  const out = {};
  for (const id of ["1", "2", "3"])
    out[id] = normalizeMember((d && d[id]) || initialMembersData[id], id);
  return out;
}

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return normalizeAll(JSON.parse(saved));
  const fresh = JSON.parse(JSON.stringify(initialMembersData));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

// 서버로 보낼 때 비밀번호는 제외
function withoutSecrets(member) {
  const copy = Object.assign({}, member);
  delete copy.password;
  return copy;
}

// [AI] 브라우저 저장. 저장 공간(약 5MB)이 가득 차면 setItem 이 오류를
// 던지므로 잡아서 안내하고 성공 여부(true/false)를 돌려줌
function saveLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    alert("저장 공간이 부족해 저장하지 못했습니다. (관리자에서 사진 정리)");
    return false;
  }
}

// 브라우저 + 서버 저장. 반환: Promise (로컬 모드면 즉시 완료)
function saveData(data) {
  // [AI] 로컬 저장부터 실패하면 서버로 보내지 않음
  if (!saveLocal(data)) {
    return Promise.reject(new Error("브라우저 저장 공간 부족"));
  }
  return pushRemote(data);
}

// 변경된 멤버만 서버에 PUT ([AI] saveData 에서 분리: 소통란처럼
// 로컬 저장 성공 여부를 먼저 확인해야 하는 곳에서 따로 호출)
function pushRemote(data) {
  if (!REMOTE_ON) return Promise.resolve({ remote: false });
  // [AI] 첫 동기화가 끝나기 전에 저장하면 오래된 브라우저 내용이 서버를 덮을 수
  // 있으므로, 동기화가 끝난 뒤에 보냄 (서버를 처음 채우는 중은 예외)
  if (!syncDone && !seeding && window.mtmSyncReady) {
    return window.mtmSyncReady.then(function () {
      return pushRemote(data);
    });
  }
  const jobs = [];
  for (const id of ["1", "2", "3"]) {
    const snap = stableStringify(data[id]);
    if (snap === syncedSnapshot[id]) continue;
    jobs.push(
      fetch(REMOTE_BASE + "/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withoutSecrets(data[id]))
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        syncedSnapshot[id] = snap;
      })
    );
  }
  return Promise.all(jobs).then(function () {
    return { remote: true };
  });
}

// 초기값으로 되돌린 데이터를 반환(저장은 saveData 로 따로)
function resetData() {
  return JSON.parse(JSON.stringify(initialMembersData));
}

// 페이지가 열릴 때 서버 데이터를 가져와 캐시와 다르면 갱신 후 새로고침
window.mtmCanReload = function () {
  return true;
};
function syncRemote() {
  if (!REMOTE_ON) return Promise.resolve(false);
  return fetch(REMOTE_BASE, { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (remote) {
      if (!remote) {
        // 서버가 비어 있으면 현재 내용으로 채움
        seeding = true;
        return saveData(loadData()).then(function () {
          seeding = false;
          return false;
        });
      }
      const merged = normalizeAll(remote);
      for (const id of ["1", "2", "3"])
        syncedSnapshot[id] = stableStringify(merged[id]);
      const local = localStorage.getItem(STORAGE_KEY);
      const changed =
        !local ||
        stableStringify(normalizeAll(JSON.parse(local))) !==
          stableStringify(merged);
      if (changed) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        if (window.mtmCanReload()) window.location.reload();
      }
      return changed;
    })
    .catch(function (err) {
      seeding = false;
      console.warn("[MTM] 서버 동기화 실패:", err);
      return false;
    })
    .then(function (changed) {
      syncDone = true;
      return changed;
    });
}
window.mtmSyncReady = syncRemote();

// [AI] 멤버 1명만 서버에서 다시 받아 오기 (새로고침 없이 화면 갱신용)
// 소통란이 실시간 알림(socket.io)을 받았을 때 사용 → Promise<member>
function syncMember(id) {
  if (!REMOTE_ON) return Promise.resolve(loadData()[id]);
  return fetch(REMOTE_BASE + "/" + id, { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (remote) {
      const all = loadData();
      if (remote) {
        all[id] = normalizeMember(remote, id);
        syncedSnapshot[id] = stableStringify(all[id]);
        saveLocal(all);
      }
      return all[id];
    });
}
