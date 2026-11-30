// [AI] 채팅 서버 설정 (서버에만 있고 브라우저로는 보내지 않음)
// - 비밀번호를 서버에 두면 개발자도구로 볼 수 없음
//   (기존 정적 페이지는 data.js 에 비밀번호가 그대로 보이는 한계가 있음)

module.exports = {
  PORT: process.env.PORT || 5000,

  // 방(room) = 소개 대상 멤버 id. 이름·색은 common/data.js 를 그대로 사용
  ROOMS: ["1", "2", "3"],

  // 당사자 모드 비밀번호 (팀원이 바꿔서 사용)
  OWNER_PASSWORDS: { 1: "1111", 2: "2222", 3: "3333" },

  // 방어 기능 설정
  COOLDOWN_SEC: 10, // 도배 방지: 같은 사람이 다시 쓰기까지 기다릴 시간
  MAX_LENGTH: 200, // 메시지 최대 글자 수
  MAX_NICKNAME: 12, // 닉네임 최대 글자 수
  BAD_WORDS: ["바보", "멍청이", "욕설"], // 금칙어 (팀에서 수정)
  HISTORY_LIMIT: 100, // 입장할 때 보여줄 최근 메시지 수

  // 대화 저장 파일
  DATA_FILE: __dirname + "/data/messages.json"
};
