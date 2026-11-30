// ===== 팀원 3명 초기 데이터 + LocalStorage 유틸 =====
// 내용은 모두 임시(placeholder)입니다. 각자 실제 내용으로 바꿔주세요.

function makeMember(id, name, nickname, intro, color) {
  return {
    id: id,
    name: name,
    nickname: nickname,
    oneLineIntro: intro,
    color: color,
    avatar: "",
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
      milestones: {
        2026: "현재 대학생, 웹 개발 기초 다지기",
        2028: "졸업 및 첫 취업 준비",
        2030: "주니어 개발자로 첫 프로젝트 리딩",
        2033: "팀의 핵심 개발자로 성장",
        2036: "시니어 ICT 융합 엔지니어"
      },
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
}

const initialMembersData = {
  1: makeMember(
    1,
    "김태희",
    "Player 1",
    "한 줄 자기소개를 적어주세요.",
    "#ef7d57"
  ),
  2: makeMember(
    2,
    "최민준",
    "Player 2",
    "한 줄 자기소개를 적어주세요.",
    "#41a6f6"
  ),
  3: makeMember(
    3,
    "최명준",
    "Player 3",
    "한 줄 자기소개를 적어주세요.",
    "#a7f070"
  )
};

// [AI] 관리자 페이지에서 "내보내기"한 JSON 을 멤버 번호 칸에 붙여 넣으면
// 처음 접속하는 모든 브라우저에서 그 내용으로 시작한다.
// (이미 접속한 브라우저는 관리자의 Reset Data 를 한 번 눌러야 반영됨)
const MEMBER_CONTENT = { 1: {}, 2: {}, 3: {} };
for (const id in MEMBER_CONTENT) {
  Object.assign(initialMembersData[id], MEMBER_CONTENT[id]);
}

const MASTER_PASSWORD = "0000";
const STORAGE_KEY = "mtmData";

// localStorage에 있으면 불러오고, 없으면 초기값 저장
function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  saveData(initialMembersData);
  return JSON.parse(JSON.stringify(initialMembersData));
}
// [AI] 저장 공간(약 5MB)이 가득 차면 setItem 이 오류를 던져
// 소통란 글쓰기 등이 멈추므로, 잡아서 알려주고 성공 여부를 돌려줌
function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    alert("저장 공간이 부족해 저장하지 못했습니다. (관리자에서 사진 정리)");
    return false;
  }
}
function resetData() {
  localStorage.removeItem(STORAGE_KEY);
  return loadData();
}
