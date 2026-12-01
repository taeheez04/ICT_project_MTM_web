# AI 수정 내역 (claude/checklist-fixes 브랜치)

> 2026-12-01 새벽, 김태희 요청으로 AI(Claude)가 작업했습니다.
> **main 브랜치는 건드리지 않았습니다.** 확인 후 PR 로 합쳐 주세요.
> 기준: 수정 체크리스트 3판 (과제 PDF + 강의 PDF + 실습 폴더 + 기획 메모장)

## 작업 전 질문에 대한 답 (반영함)
- 폴더명: 영문으로 변경
- 선택 항목: 배운 기술 선택 항목, 관리자 파일명 hideonweb, jQuery 한 곳
  (숨기기 버튼 관리자 전용은 선택하지 않아 그대로 둠)
- 채팅: socket.io + 대화 저장, 별도 폴더(`chat`)
- AI 표기: 함수·블록마다 `[AI]`

## 하지 않은 것 (요청대로)
- 보고서·발표 ppt
- 팀원이 채워야 할 내용: `common/data.js` 의 한 줄 소개, 스토리, 취향,
  Deep, 목표, 10년 후, 연락처 (줄바꿈 정리만 하고 글자는 그대로)
- `common/mtm.md`, `ict_김최최.txt`, `git 사용법.txt`, `figma-sheet.html`

## 커밋별 내용
1. **폴더명 영문화·폰트 로컬화**
   - `메인 소개 미래 소통란 대시보드 관리자 그 외` →
     `main story future talk dashboard admin common`, 모든 경로 수정
   - `admin/admin.html` → `admin/hideonweb.html`
   - Galmuri 폰트를 `common/fonts` 에 포함 (인터넷 없어도 동작)
   - 최상위 `index.html` (main 으로 이동)
2. **웹별 보완 + 배운 기술** (아래 표)
3. **코드 줄 80자 이내 정리** (prettier, 내용 변경 없음)
4. ~~**소통란 실시간 채팅** (`chat` 폴더)~~ → 12-01 팀 결정으로 삭제, `server` 폴더(파일 서버·후기 알림)로 대체
5. **문서**: `common/README.md` 경로·출처·AI 표기 규칙, 이 파일

## 웹별로 바꾼 것

| 페이지 | 바꾼 것 | 배운 기술 |
| --- | --- | --- |
| 메인 | 카드 클릭으로도 퀵메뉴(터치 대응), 키보드 1·2·3 선택·Esc 해제, `escapeChar` → `escapeHTML` 통일 | click, onkeydown, e.key, stopPropagation |
| 소개 | Story·Favorites·Deep 하위 메뉴, "다음 시기 ▼" 버튼, 이미지가 다 받아진 뒤 표시(경로 틀리면 안내), 사진 우클릭 방지 | scrollTo, scrollBy, img.onload/onerror, oncontextmenu, setTimeout |
| 미래 | 기간 라디오 필터(전체·단기·중기·장기, EXP 는 전체 기준 유지), 연도 슬라이더에 따라 명함 직업 변경, 명함 팝업 + 닫기 | radio checked, onchange, window.open, document.write, window.close |
| 소통란 | 도배 방지 쿨타임 새로고침해도 유지, 댓글 눌러 답글 접기/펼치기(숨기기 버튼의 stopPropagation 이 실제로 의미 있어짐), 글자 수, 닉네임 onfocus 안내, 채팅 버전 링크 | onkeyup, onfocus, 이벤트 버블링, localStorage |
| 관리자 | `sanitize()` 가 따옴표·세미콜론을 지우던 문제 수정, 3회 틀리면 30초 잠금, 목표 수정(prompt)·달성 체크, 목표 삭제 확인, **소개·미래 내용 수정 화면**(스토리·취향·Deep·명함·편지) | setTimeout, prompt, confirm, select onchange |
| 관리자 확장 (`admin/admin-more.js`) | 기본 정보·연락처·대표 색·**대표 사진 업로드**, 스토리·취향·Deep **항목 추가/삭제**, 취향 **사진 업로드**(canvas 로 축소 후 localStorage), 연도별 미래 문구 추가/수정/삭제, 소통란 **숨기기·보이기·답글 삭제**, 내용 **내보내기/가져오기(JSON)** | FileReader, canvas, Blob, 정규식 검사, onchange |
| 대시보드 | **강의 핵심 기술 적용 현황판**(기획서 7.2 ④, 분류 필터는 jQuery), 시스템 정보에 location·history (이전 페이지 버튼은 "메인으로"와 겹쳐 삭제) | jQuery .on/.show/.hide, location, history.length |
| 공통 | 폰트 로컬, README 출처·AI 표기 | — |

## 확인한 방법
- 모든 페이지(멤버 1~3 포함)를 Chrome 에서 파일로 열어 콘솔 오류 없음
- 기능 26개 자동 클릭 시험 통과 (Deep 메뉴는 페이지 끝이라 더 못 내려가는
  것이 정상)
- 채팅: 실제 express·socket.io 는 설치가 막혀 있어, 같은 사용법의 간단한
  대체 모듈로 두 창 실시간 채팅·당사자 답글·숨김·방 전환·기록 불러오기
  시험 통과. `config.js` 가 브라우저로 안 보이는 것도 확인.
  **팀에서 `npm install` 후 한 번 실행 확인 필요**

## 팀에서 해야 할 것
- [ ] `common/data.js` 내용 채우기 (3명) — 관리자 페이지의 새 "내용 수정"
      화면으로도 입력 가능하지만, 브라우저에만 저장되므로 **최종본은
      data.js 에 직접** 적어야 다른 PC 에서도 보임
- [ ] 취향 이미지 파일을 넣고 `img` 경로 적기 (예: `../common/img/food1.png`)
- [ ] 금칙어 목록 정하기: `talk/talk.js` 의 `badWords`
- [ ] (선택) 연도별 명함을 따로 쓰고 싶으면 data.js 의 `futureVision` 에
      `cardByYear: { "2030": { job: "...", location: "..." } }` 추가
- [ ] `server` 폴더 `npm install` → `npm start` 실행 확인 (실제 패키지로)
- [ ] 제출 zip 만들고 **풀어서 다시 실행** (`server/node_modules`,
      `server/uploads` 안의 파일, `.git` 제외)
- [ ] 보고서·ppt (외부 자료 출처는 `common/README.md` 표 사용)

## 발표 때 질문 대비 메모
- **mouseenter vs mouseover**: 강의 예제는 onmouseover/onmouseout.
  메인 카드는 안쪽 요소(아바타, 버튼)로 마우스가 움직일 때마다 다시 실행되지
  않도록 mouseenter/mouseleave 를 씀.
- **stopPropagation**: 소통란 댓글을 누르면 답글이 접히는데, 숨기기 버튼을
  눌렀을 때는 버블링을 막아 답글이 같이 접히지 않음 → 직접 시연 가능.
- **잘못된 ?id**: `?id=4` 처럼 없는 멤버면 `getMemberId()` 가 1번으로 처리
  (예외 처리).
- **보안 한계**: 정적 페이지라 관리자 비밀번호가 data.js 에 보임 →
  파일 업로드는 서버(server/members.js)가 비밀번호를 다시 확인해서 보완.
- **document.write**: 페이지 로딩이 끝난 뒤 현재 문서에 쓰면 내용이 지워지므로,
  새로 연 팝업 창에만 사용.

## Reset 실수 방지
- "Reset Data" → ⚠ 위험 경고 창(무엇이 지워지는지 표시, 기본 선택은 취소)
  → "그래도 초기화할래요" → 로그인한 비밀번호 입력 → 초기화
- **마스터(0000) 로그인에서만** Reset 버튼이 보이고, 비밀번호도 `0000` 만 통과
  (멤버 로그인에서는 버튼이 숨겨지고, 강제로 열어도 막힘)
- 3번 틀리면 창이 닫히며 취소. Esc / 바깥 클릭도 취소

## 전체 점검 후 수정 (26-12-01)
- 저장 공간 초과 시 소통란 글쓰기가 오류로 멈추고 글이 사라지던 문제
  → `saveData()` 가 실패를 잡아 안내하고, 글과 입력 내용은 유지
- 관리자에서 2026년 미래 문구를 지우면 미래 페이지 문구·명함이 빈칸이던 문제
  → 가장 이른 연도 문구로 대신 표시

## main 합치기 (claude/merge-main, 26-12-01)
main 에 먼저 들어간 PR #4(관리자 편집·달력·공유 저장)와 PR #5(Firebase 연결)를
영문 폴더 구조로 옮겨 합침. main 쪽 관리자를 기준으로 하고 겹치는 AI 기능은 정리.

| 구분 | 처리 |
| --- | --- |
| 관리자 기본 | main 의 admin.js·admin.css (작업본 → 저장 버튼, Firebase 공유) 사용 |
| 정리(삭제)한 AI 기능 | 사진 업로드(readPhoto) → main 의 `resizeImageFile`, 스토리·취향·Deep 편집(EDIT_FIELDS) → main 편집 화면, `MEMBER_CONTENT`(코드에 붙여넣어 공유) → Firebase 가 대신함 |
| 남긴 AI 기능 (`admin-more.js`) | 로그인 3회 잠금, 이름·닉네임·연락처, 10년 후 명함·편지·연도 문구, 방명록 숨기기·답글 삭제, 목표 달성 체크, 백업 내보내기/가져오기, Reset 경고·비밀번호 확인 — 모두 main 방식(저장 버튼)에 맞춤 |
| data.js | main 의 Firebase 동기화 + `saveLocal`(저장 공간 초과 안내)·`pushRemote` 분리 |
| 버그 수정 | main 의 `safeImageSrc` 가 폴더 경로 사진(`../common/img/…`)을 막던 문제 → `imageSrc()` 추가 / chat 서버가 새 data.js 를 못 읽던 문제(window 없음) / 서버 저장 실패 시 처리 안 된 Promise 오류 |
| 경로 | `그 외/config.js` → `common/config.js` 등, 모든 페이지에 config.js 연결 |

### 데이터 수정 순서 (합친 뒤)
1. `admin/hideonweb.html?id=번호` → 비밀번호
2. 고치고 **저장** → Firebase 에 올라가 모든 방문자에게 반영
3. Reset 하기 전에는 "내보내기"로 백업 권장

## 파일 서버 + 후기 승인 방명록 (claude/file-server, 26-12-01)
요청: 글자는 base(Firebase), 사진·음악은 서버로 주고받기 / 실시간 채팅 삭제 /
방명록은 쇼핑몰 후기처럼 주인이 수락한 글만 게시 / 파일 업로드·삭제는 페이지 주인만.

| 구분 | 내용 |
| --- | --- |
| 삭제 | `chat` 폴더 전체, 소통란의 채팅 링크 |
| 새 서버 (`server/`) | Express + body-parser + morgan + multer + socket.io. REST `/api/files` (GET 목록·1개, POST JSON·폼 업로드, DELETE), `/uploads` 정적 제공, 웹 전체도 함께 제공(localhost:5000) |
| 업로드 방식 | 사진: 브라우저에서 줄인 뒤 JSON(base64) → body-parser / 음악: FormData → multer |
| 권한 | 업로드는 페이지 주인 비밀번호만(서버에서 다시 확인, 마스터 불가) / 삭제는 비밀번호 검사 없음(요청) |
| 웹 공통 (`common/server.js`) | 서버 확인, 업로드·목록·삭제, socket.io 클라이언트 붙이기. **localhost:5000 으로 열었을 때만** 동작 → 파일로 열면 서버를 찾지 않아 콘솔 오류 없음 |
| 관리자 (`admin/admin-files.js`) | "내 파일" 목록(미리보기·사용 중 표시·삭제), 프로필·좋아하는 것 "자료 올리기"에서 사진/음악 업로드, 새 후기 실시간 알림 + 불러오기, 저장 후 소통란에 갱신 알림 |
| 소통란 | 글은 `status: "pending"` 으로 저장, 쓴 사람에게만 "승인 대기" 표시, 주인이 수락하면 모두에게 보임, 수락 즉시 열린 화면 갱신(socket.io) |
| 관리자 방명록 | 승인 대기 글을 위에 모아 "수락 / 거절" 버튼, 대기 건수 표시 |
| 소개 | 좋아하는 것 카드에 음악 "▶ 들어보기" + 진행 막대 (Audio play/pause, ontimeupdate, onended, onerror) |
| 대시보드 | 파일 서버 상태·멤버별 파일 수, 방명록 승인 대기 수, 기술 현황판에 **통신·서버** 분류 13개 추가 |
| 버그 수정 | 파일 삭제 시 실시간 알림으로 목록이 먼저 다시 그려지면 삭제 후처리가 멈추던 문제 |

### 시험
- `server/test-store.js` 18개 통과 (실제 node 로 실행)
- 인터넷이 막혀 npm 설치가 안 되므로 express·body-parser·morgan·multer·socket.io 와
  같은 사용법의 간단한 대체 모듈 + 가짜 Firebase 로 브라우저 3개 통합 시험 27개 통과
  (후기 등록→알림→수락→다른 화면 즉시 반영, 거절, 사진·음악 업로드, 음악 재생, 삭제, 마스터 업로드 차단, 대시보드)
- 서버 없이 파일로 열었을 때 12개 페이지 콘솔 오류 없음
- **실제 패키지로는 아직 실행 안 함 → 팀에서 `npm install && npm start` 확인 필요**

### 추가 수정 (12-01 오후)
- 등록 위치 정리: 프로필 → 메인 카드, **스토리 단계별 사진**(신규) → 소개 타임라인,
  좋아하는 것 자료(사진·음악) → 소개 카드. "내 파일"의 직접 올리기는 어디에도
  붙지 않아 헷갈려서 삭제하고 목록·삭제만 남김.
- 스토리 사진: `story.html` 에 `<template>` 사진란 추가 → 사진 있으면 사진→글,
  없으면 사진란을 지워 글만 (서버가 꺼져 사진을 못 받아도 지움).
- 서버가 닫히면 모든 올리기 버튼을 "⚠ 서버 닫힘 (503)" + 흐리게 + 클릭 불가.
  서버 없을 때 사진을 base 에 작게 넣던 예전 방식은 삭제(파일은 서버로만).

## 미래 페이지 체크리스트 읽기 전용 (claude/future-checklist-readonly, 26-12-01)
- 미래 페이지 목표 체크박스를 `disabled` 로 잠그고, `onclick` 에서
  `preventDefault()` 로 한 번 더 막음 (개발자 도구로 잠금을 풀어도 안 바뀜)
- 미래 페이지에서 목표를 저장(`saveData`)하던 코드 삭제 → 달성 체크는
  **관리자 페이지에서만** 하고 저장 버튼으로 반영
- 목록 아래 "🔒 달성 체크는 관리자만 할 수 있어요" 안내, 잠긴 체크박스도
  멤버 색 그대로 보이게 CSS 추가
- 대시보드 현황판 "onchange · checkbox" 쓰인 곳을 관리자 달성 체크로 변경
- 상세설명 txt 4.3·5.1 갱신

### 추가 수정 (12-01 오후 2)
- 소개 "다음 시기 ▼" 버튼 삭제 (story.html 버튼, story.css `.next-btn`, story.js `setupNextStage`),
  대시보드 현황판 scrollBy 항목 정리 → `scrollBy` 는 이제 쓰지 않음(scrollTo 만)
- 사진 편집 창 (`admin/image-editor.js`): 카카오톡처럼 비율·위치(드래그)·확대(휠·슬라이더)·
  회전·저장 크기를 고른 뒤 올림. 프로필·좋아하는 것 1:1, 스토리 16:9/4:3/1:1/원본
- 다른 컴퓨터 접속: 서버를 `0.0.0.0` 으로 실행하고 접속 주소 출력, base 에는
  `/uploads/..` 경로만 저장(예전 `http://localhost:5000/..` 주소도 자동 변환)
