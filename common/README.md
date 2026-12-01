# MTM 프로토타입

`main/index.html` 을 브라우저로 열면 됩니다. 서버 설치 없이도 동작합니다.
(최상위 `index.html` 을 열어도 main 으로 이동합니다)

사진·음악 파일과 방명록 실시간 알림까지 쓰려면 파일 서버를 켜고
**http://localhost:5000** 으로 접속하세요. (`server/README.md` 참고)

```bash
cd server && npm install && npm start
```

| 무엇 | 어디에 저장 |
| --- | --- |
| 글자(소개·목표·명함·방명록 글) | Firebase 공유 DB (`common/config.js` 의 `MTM_DB_URL`) |
| 사진·음악 파일 | 파일 서버 `server/uploads/` (Firebase 에는 주소만) |

## 폴더 구성
| 폴더 | 내용 |
| --- | --- |
| main | 로딩 화면 + 캐릭터 선택 (index.html, main.css, main.js) |
| story | 스토리 / 좋아하는 것 / Deep (story.*) — `?id=1~3` |
| future | 목표 체크리스트 / 10년 후 (future.*) |
| talk | 방명록(후기 승인 방식) + 방어 기능 (talk.*) |
| admin | 숨은 수정 페이지 (hideonweb.html, admin.*, admin-more.js, admin-files.js, datepicker.js) — 서브 페이지 하단 "▲ MTM" 더블클릭 |
| dashboard | 발표용 통계 + 시스템 정보 + 강의 기술 현황판 (dashboard.*) |
| common | 공통 파일(common.css, common.js, data.js, config.js, server.js, firebase-rules.json), 폰트(fonts), jQuery(lib), 기획서(mtm.md), 피그마용 시안(figma-sheet.html), 이 README |
| server | 파일 서버: 사진·음악 업로드 + 방명록 실시간 알림 (Express, socket.io) — `server/README.md` |

관리자 임시 비밀번호: 멤버1 1111 / 멤버2 2222 / 멤버3 3333 / 마스터 0000

데이터는 `common/data.js` 초기값 → 브라우저 localStorage 에 저장됩니다.
디자인(피그마): https://www.figma.com/design/2af5xZDESxHiZty2qZBW3R

## 공유 저장(Firebase) 설정

수정사항을 모든 방문자에게 반영하려면 `common/config.js`의 `MTM_DB_URL`에
Firebase Realtime Database 주소를 넣으세요. (현재 팀 주소가 들어 있음)

1. Firebase 콘솔에서 프로젝트 생성 → Realtime Database 만들기
2. 규칙(Rules)에 `common/firebase-rules.json` 내용을 붙여넣고 게시
   (`mtmData/1~3` 에만 쓸 수 있고, 색상·길이를 검사하며, 비밀번호는 저장하지 않음)
3. 데이터베이스 주소(예: `https://xxx-default-rtdb.firebaseio.com`)를
   `MTM_DB_URL`에 입력

비워두면 각자 브라우저(localStorage)에만 저장됩니다.

## 외부 자료 출처 (과제 안내 6. 유의사항)
| 자료 | 출처 | 라이선스 | 쓰인 곳 |
| --- | --- | --- | --- |
| Firebase Realtime Database | https://firebase.google.com | 서비스 이용 (REST API) | 관리자·소통란 공유 저장 |
| Galmuri 폰트 (Galmuri11, Galmuri9) | https://github.com/quiple/galmuri | SIL OFL 1.1 (`common/fonts/OFL.md`) | 전체 화면 글꼴 |
| jQuery 4.1.0 | https://jquery.com | MIT | 대시보드 기술 현황판 필터 |
| express, body-parser, morgan, multer, socket.io | npm | MIT | server 폴더 (파일 서버) |

## AI 사용 표기
`// [AI]`, `/* [AI] */`, `<!-- [AI] -->` 가 붙은 함수·블록은 AI(Claude)가
작성하거나 수정한 부분입니다. 표기가 없는 부분은 팀원이 작성한 코드이거나, main 브랜치의 PR #4·#5
(관리자 편집·Firebase 공유 저장)에서 합쳐진 코드입니다.
`server` 폴더, `common/server.js`, `admin/admin-files.js` 는 전체가 AI 작성입니다.
