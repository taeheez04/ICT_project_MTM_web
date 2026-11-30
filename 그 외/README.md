# MTM 프로토타입

`메인/index.html` 을 브라우저로 열면 됩니다. 서버 설치 필요 없음.

## 폴더 구성
| 폴더 | 내용 |
| --- | --- |
| 메인 | 로딩 화면 + 캐릭터 선택 (index.html, main.css, main.js) |
| 소개 | 스토리 / 좋아하는 것 / Deep (story.*) — `?id=1~3` |
| 미래 | 목표 체크리스트 / 10년 후 (future.*) |
| 소통란 | 방명록 + 방어 기능 (talk.*) |
| 관리자 | 숨은 수정 페이지 (admin.*) — 서브 페이지 하단 "▲ MTM" 더블클릭 |
| 대시보드 | 발표용 통계 + 시스템 정보 (dashboard.*) |
| 그 외 | 공통 파일(common.css, common.js, data.js), 기획서(mtm.md), 피그마용 시안(figma-sheet.html), 이 README |

관리자 임시 비밀번호: 멤버1 1111 / 멤버2 2222 / 멤버3 3333 / 마스터 0000

데이터는 `그 외/data.js` 초기값 → 브라우저 localStorage 에 저장됩니다.
디자인(피그마): https://www.figma.com/design/2af5xZDESxHiZty2qZBW3R

## 공유 저장(Firebase) 설정

수정사항을 모든 방문자에게 반영하려면 `그 외/config.js`의 `MTM_DB_URL`에 Firebase Realtime Database 주소를 넣으세요.

1. Firebase 콘솔에서 프로젝트 생성 → Realtime Database 만들기
2. 규칙(Rules)에 `그 외/firebase-rules.json` 내용을 붙여넣고 게시 (`mtmData/1~3` 에만 쓸 수 있고, 색상·길이를 검사하며, 비밀번호는 저장하지 않음)
3. 데이터베이스 주소(예: `https://xxx-default-rtdb.firebaseio.com`)를 `MTM_DB_URL`에 입력

비워두면 각자 브라우저(localStorage)에만 저장됩니다.
