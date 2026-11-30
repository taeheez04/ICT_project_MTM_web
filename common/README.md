# MTM 프로토타입

`main/index.html` 을 브라우저로 열면 됩니다. 서버 설치 필요 없음.
(최상위 `index.html` 을 열어도 main 으로 이동합니다)

## 폴더 구성
| 폴더 | 내용 |
| --- | --- |
| main | 로딩 화면 + 캐릭터 선택 (index.html, main.css, main.js) |
| story | 스토리 / 좋아하는 것 / Deep (story.*) — `?id=1~3` |
| future | 목표 체크리스트 / 10년 후 (future.*) |
| talk | 방명록 + 방어 기능 (talk.*) |
| admin | 숨은 수정 페이지 (hideonweb.html, admin.*) — 서브 페이지 하단 "▲ MTM" 더블클릭 |
| dashboard | 발표용 통계 + 시스템 정보 + 강의 기술 현황판 (dashboard.*) |
| common | 공통 파일(common.css, common.js, data.js), 폰트(fonts), jQuery(lib), 기획서(mtm.md), 피그마용 시안(figma-sheet.html), 이 README |
| chat | (선택) 소통란 실시간 채팅 — 서버 실행 필요, `chat/README.md` 참고 |

관리자 임시 비밀번호: 멤버1 1111 / 멤버2 2222 / 멤버3 3333 / 마스터 0000

데이터는 `common/data.js` 초기값 → 브라우저 localStorage 에 저장됩니다.
디자인(피그마): https://www.figma.com/design/2af5xZDESxHiZty2qZBW3R

## 외부 자료 출처 (과제 안내 6. 유의사항)
| 자료 | 출처 | 라이선스 | 쓰인 곳 |
| --- | --- | --- | --- |
| Galmuri 폰트 (Galmuri11, Galmuri9) | https://github.com/quiple/galmuri | SIL OFL 1.1 (`common/fonts/OFL.md`) | 전체 화면 글꼴 |
| jQuery 4.1.0 | https://jquery.com | MIT | 대시보드 기술 현황판 필터 |
| express, socket.io | npm | MIT | chat 폴더 (선택 기능) |

## AI 사용 표기
`// [AI]`, `/* [AI] */`, `<!-- [AI] -->` 가 붙은 함수·블록은 AI(Claude)가
작성하거나 수정한 부분입니다. 표기가 없는 부분은 이번 작업(claude/checklist-fixes 브랜치) 이전부터 있던 코드입니다.
`chat` 폴더는 전체가 AI 작성입니다.
