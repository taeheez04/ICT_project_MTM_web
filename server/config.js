// [수업적용] 기본문법 객체 + module.exports: 서버 설정 모음
// [AI] 파일 서버 설정 (숫자·경로를 한곳에 모아 두어 바꾸기 쉽게)
const path = require("path");

module.exports = {
  PORT: 5000, // 수업 socket.io 실습과 같은 포트
  ROOT: path.join(__dirname, ".."), // 웹 전체(main, introduce …)를 같이 제공
  UPLOAD_DIR: path.join(__dirname, "uploads"), // 올린 파일 저장 폴더
  DATA_DIR: path.join(__dirname, "data"), // 글자 데이터(mtmData.json) 폴더
  MAX_MB: 10, // 파일 1개 최대 크기
  MEMBERS: ["1", "2", "3"],
  // 받을 수 있는 파일 종류 → 저장할 확장자
  TYPES: {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/ogg": ".ogg"
  }
};
