# 🎮 MTM (Member Team Introduction) 동적 웹페이지 기획 및 설계서

> **2026학년도 2학기 ICT융합공학 기말 팀 과제**  
> **주제:** 레트로 픽셀 게임 컨셉의 3인 팀원 자기소개 동적 웹사이트  
> **심볼:** 삼각형 안의 `MTM` (3명의 팀원이 하나의 트라이앵글을 이루는 구조)

---

## 1. 프로젝트 개요

### 1.1 기획 의도 및 진로 연관성
- **기획 목적:** 정적인 포트폴리오나 자기소개 페이지에서 벗어나, 사용자가 직접 캐릭터를 선택하고 탐색하는 **레트로 RPG 게임 인터페이스**를 적용하여 팀원 3명의 개성, 과거, 현재, 그리고 10년 후의 미래(진로)를 몰입감 있게 전달합니다.
- **진로 연관성:** ICT융합공학 전공자로서 웹 프론트엔드(HTML/CSS/JS), DOM/BOM 제어, 이벤트 핸들링, 클라이언트 사이드 상태 관리 및 보안 기초(입력값 검증, 필터링)를 실제 서비스 형태로 구현해 보며, 각자의 목표 체크리스트와 10년 후 명함을 통해 구체적인 진로 비전을 시각화합니다.

### 1.2 UI/UX 컨셉 (Retro Pixel Game Aesthetic)
- **비주얼 톤:** 레트로 도트/픽셀 폰트, 픽셀 보더(테두리), RPG 상태창(EXP 게이지, LV UP 배지), 캐릭터 선택 화면 스타일을 전체 페이지에 일관되게 적용합니다.
- **인트로 연출:** 사이트 최초 진입 시 게임 로딩 화면(`LOADING... 0% → 100%`, `INSERT COIN / LIVES: 3`, `Skip to Main` 버튼)을 제공하여 게임에 접속하는 듯한 몰입감을 제공합니다.

---

## 2. 강의 내용(PDF) 핵심 기술 매핑

본 과제의 핵심 평가 기준인 **JavaScript 기반 동적 기능 구현**을 위해, 강의 자료 3종(DOM, 이벤트, BOM)의 내용을 웹사이트의 모든 기능에 아래와 같이 필수 매핑합니다.

| 강의 자료 | 핵심 개념 및 API | MTM 웹사이트 적용 기능 |
| :--- | :--- | :--- |
| **ch13_1.<br>HTML DOM** | `getElementById()`, `getElementsByClassName()`, `getElementsByTagName()` | 멤버 카드 선택, 탭 전환, 체크리스트 및 방명록 DOM 요소 탐색 |
| | `innerHTML`, `style` 프로퍼티 동적 제어 | 선택한 멤버(`id`)에 따른 프로필·스토리 동적 렌더링, 호버 시 카드 확대/블러 처리 |
| | `this` 키워드 | 클릭한 카드 뒤집기(Deep 페이지), 버튼 활성화 상태 변경 |
| | `createElement()`, `appendChild()`, `removeChild()`, `parentElement` | 방명록 댓글/대댓글 동적 생성 및 삭제, 관리자 페이지 체크리스트 항목 추가/삭제 |
| **ch13_2.<br>이벤트** | `addEventListener()`, 익명 함수 | 모든 버튼, 탭, 슬라이더, 카드 인터랙션 이벤트 바인딩 |
| | `onmouseover` / `onmouseout` (또는 `mouseenter` / `mouseleave`) | 메인 페이지 캐릭터 카드 호버 시 포커스 확대, 나머지 카드 흐림(Blur) & 퀵 메뉴 노출 |
| | `onload`, `new Image()` | 페이지 초기화 및 좋아하는 것(음식/음악/취미) 카드 이미지 프리로딩 |
| | `onfocus` / `onblur` | 방명록 닉네임 미입력 시 경고 및 포커스 강제 이동(`obj.focus()`) |
| | `onchange`, `onclick`, 체크박스 `checked` | 목표 체크리스트 체크 시 EXP(진행 막대) 실시간 계산, 10년 후 연도 슬라이더 조작 |
| | `onkeydown` / `onkeyup`, `onsubmit`, `preventDefault()`, `stopPropagation()` | Enter 키로 방명록 등록, 폼 기본 전송 차단 및 유효성 검사, 카드 내부 버튼 클릭 시 이벤트 버블링 방지 |
| | `oncontextmenu` | (선택 적용) 멤버 프로필 이미지 우클릭 다운로드 방지 알림 |
| **ch13_3.<br>BOM** | `setInterval()` / `clearInterval()`, `setTimeout()` | 게임 로딩 게이지 애니메이션, 방명록 도배 방지 쿨타임 타이머, D-Day 실시간 계산 |
| | `window.location` (`href`, `search`, `hash`) | 멤버별 페이지 이동 및 URL 파라미터(`?id=1`) 파싱을 통한 데이터 바인딩 |
| | `window.location.href` | 왼쪽 위 `▲ MTM` 로고(홈 버튼) 클릭 시 멤버 선택 화면으로 이동 |
| | `window.open()` / `close()` | 하단 푸터의 GitHub/Instagram 외부 링크 및 10년 후 명함 팝업 미리보기 |
| | `window.scrollTo()` / `scrollBy()` | 스토리 타임라인 섹션 이동 및 맨 위로 가기(Top) 버튼 |
| | `window.print()`, `onbeforeprint`, `onafterprint` | **10년 후 미래 명함 인쇄하기** (인쇄 시에만 MTM 워터마크/로고 표시) |
| | `navigator`, `screen` | 발표용 대시보드(System Info)에 접속 브라우저 및 해상도 정보 실시간 출력 |

---

## 3. 페이지별 상세 설계

### 3.0 인트로 로딩 화면 (Retro Loading Screen)
- **구성:** 삼각형 MTM 로고, 픽셀 로딩 프로그레스 바(`0% ~ 100%`), `INSERT COIN` 문구, `Skip to Main ▶` 버튼.
- **동작:** `setInterval()`을 이용해 로딩 바가 채워지며 완료 시 메인 페이지로 자동 전환(`clearInterval()` + 화면 전환). 스킵 버튼 클릭 시 즉시 메인으로 이동.

### 3.1 메인 페이지 - 캐릭터 선택 (`/main/MTM`)
- **레이아웃:** `CHOOSE YOUR HERO / 멤버 선택` 타이틀 아래 3명의 팀원 캐릭터 카드 배치.
- **내용:** 각 멤버의 픽셀 아바타(또는 사진), 이름, 한 줄 소개.
- **동적 기능:**
  - 특정 카드에 마우스를 올리면(`mouseenter`) 해당 카드는 살짝 확대(`scale`)되고, 나머지 2개의 카드는 흐려짐(`blur` + `opacity` 감소).
  - 호버된 카드 위(또는 하단)에 **바로가기 퀵 메뉴**(`Intro`, `Future`, `Guestbook`)가 팝업처럼 나타나 원하는 페이지로 즉시 이동 가능.

### 3.2 소개 페이지 (`/MTM/story/:id`)
- **공통 UI (모든 서브 페이지 적용):**
  - **상단 헤더(GNB):** 학교 홈페이지 스타일의 상단 메뉴 바 (`Introduce` | `Future` | `Talk`). 왼쪽 위 `▲ MTM` 로고를 클릭하면 멤버 선택 화면으로 돌아가며, 별도의 Back 버튼은 두지 않는다. `Introduce` 안에서 Story · Favorites · Deep이 아래로 스크롤하며 이어진다.
  - **하단 푸터(Footer):** 선택된 멤버의 전화번호, 이메일, GitHub 계정, Instagram 계정 링크 및 숨겨진 관리자 진입 트리거(예: MTM 로고 더블클릭 또는 특정 키 조합).
- **서브 섹션 1: 스토리 (Story)**
  - **내용:** 생애 타임라인 (`초등학교` → `중학교` → `고등학교` → `입대 전` → `현재 LV UP!`).
  - **기능:** 스크롤 이벤트(`window.scrollY`)에 반응하여 현재 보고 있는 시기의 타임라인 노드가 활성화되고 상세 내용이 나타남.
- **서브 섹션 2: 좋아하는 것 (Favorites)**
  - **내용:** 음식, 음악, 취미 공유.
  - **기능:**
    - **큰 틀(카테고리 전환):** 상단 아이콘 탭(🍔 음식 / 🎵 음악 / 🎮 취미) 클릭 시 카테고리 전환.
    - **작은 틀(카드 캐러셀):** 좌/우 화살표 버튼(`<`, `>`) 및 하단 인디케이터 점 클릭 시 추천 카드가 슬라이드되며 전환(`new Image()` 활용).
- **서브 섹션 3: Deep한 나 (Deep)**
  - **내용:** 대비되는 4가지 주제 (`MBTI ↔ 혈액형`, `강점 ↔ 단점`, `고난 ↔ 행복한 기억`, `내가 생각하는 나 ↔ 남이 보는 나`).
  - **기능:** 카드 클릭 시(`onclick` + `this`) 3D Flip 애니메이션으로 앞면과 뒷면이 뒤집히며 대비되는 내용을 확인.

### 3.3 미래 설계 페이지 (`/MTM/future/:id`)
- **섹션 1: 목표 체크리스트 (FUTURE QUEST)**
  - **내용:** 단기, 중기, 장기 목표 리스트.
  - **기능:**
    - 체크박스 클릭 시 달성률 계산 → RPG 경험치 바(`EXP: 70%`)가 동적으로 증가/감소.
    - `Date` 객체를 이용해 각 목표일까지 남은 **D-Day**(`D-120`) 자동 계산 및 출력.
    - 항목의 추가/삭제/수정은 관리자 페이지와 연동.
- **섹션 2: 10년 후 나의 미래 (10-Year Future Vision)**
  - **내용:** 10년 후(2036년)의 직업, 사는 곳, 하루 일과, 미래의 나에게 보내는 편지.
  - **기능:**
    - **연도 슬라이더 (`2026 ~ 2036`):** `<input type="range">`의 `onchange`/`oninput` 이벤트에 따라 연도별 마일스톤 텍스트와 10년 후 명함 정보가 동적으로 변화.
    - **10년 후 명함 인쇄:** `window.print()` 버튼을 배치하여 명함만 깔끔하게 출력 가능(`onbeforeprint`/`onafterprint` 활용).

### 3.4 소통란 - 방명록 및 질문 (`/MTM/talk/:id`)
- **내용:** 방문자가 해당 멤버에게 응원/질문 댓글을 남기고, 당사자가 대댓글을 다는 채팅/방명록 UI.
- **동적 기능:**
  - `createElement()`와 `appendChild()`를 이용한 실시간 댓글 리스트 렌더링.
  - 닉네임 미입력 시 댓글 작성 불가 (`onblur` / `onsubmit` 체크 및 포커스 이동).
- **4대 방어 기능 (클라이언트 측 유효성 검증):**
  1. **빈 글 금지:** `.trim() === ""` 검사로 공백만 입력된 글 차단.
  2. **도배 방지:** `setTimeout()` / 타임스탬프 비교를 통해 마지막 작성 후 **10초 쿨타임** 적용.
  3. **금칙어 필터:** 금칙어 배열(`badWords`)을 순회하며 포함 시 등록 차단 또는 `***` 자동 치환.
  4. **숨김 처리:** 부적절한 댓글이나 비밀글을 토글 버튼으로 가림(`숨겨진 메시지입니다.`) 처리.

### 3.5 수정 페이지 - 관리자 모드 (`/MTM/hideonweb/:id`)
- **접근 제어:** 일반 네비게이션에 노출되지 않는 숨은 URL(`/MTM/hideonweb/:id` 또는 `admin.html?id=1`) + 비밀번호 인증 모달.
- **계정 정책 결정 (권장안):** **각 멤버별 개별 비밀번호 + 전체 관리자(마스터) 비밀번호** 방식 채택.
  - 본인 비밀번호 입력 시 본인(`:id`) 데이터만 수정 가능, 마스터 비밀번호 입력 시 3명 모두 전환하며 수정 가능.
- **보안 처리 (SQL Injection / XSS 기초 방어 개념 적용):**
  - 입력값 내 특수문자(`<`, `>`, `'`, `"`, `;`, `--`) 이스케이프(Sanitize) 처리 함수를 구현하여 스크립트 삽입(XSS) 및 SQL 해킹 패턴 방어 로직을 코드로 구현하고 발표 시 강조.
- **CRUD 기능 (GET / POST / PUT / DELETE 개념 매핑):**
  - **GET (조회):** 현재 멤버의 소개글, 체크리스트, 방명록 데이터 불러오기.
  - **POST (생성):** 목표 체크리스트 새 항목 추가, 방명록 대댓글(Reply) 등록.
  - **PUT (수정):** 한 줄 소개, 스토리 내용, 목표 텍스트 수정.
  - **DELETE (삭제):** 체크리스트 항목 삭제, 방명록 스팸 댓글 영구 삭제.

---

## 4. 라우팅, API 및 데이터 구조 설계

### 4.1 URL 라우팅 설계
별도의 백엔드 서버(DB) 없이 순수 HTML/CSS/JS로 구동되므로, 기획한 RESTful URL 컨셉을 **정적 파일 + URL 쿼리스트링(`window.location.search`)** 구조로 매핑하여 구현합니다.

| 페이지 | 기획 라우팅 경로 (컨셉) | 실제 구현 경로 (Static + Query) | 비고 |
| :--- | :--- | :--- | :--- |
| 인트로 / 메인 | `/main/MTM` | `index.html` | 로딩 후 메인 카드 표시 |
| 소개 페이지 | `/MTM/story/:id` | `pages/story.html?id=1` | `id`: 1, 2, 3 (멤버 구분) |
| 미래 설계 | `/MTM/future/:id` | `pages/future.html?id=1` | 체크리스트 + 10년 후 |
| 소통란(방명록) | `/MTM/talk/:id` | `pages/talk.html?id=1` | 방명록 + 4대 방어기능 |
| 관리자 수정 | `/MTM/hideonweb/:id` | `pages/admin.html?id=1` | 숨은 경로 + 인증 |
| 발표 대시보드 | `/MTM/dashboard` | `pages/dashboard.html` | 발표 시연용 통계/시스템 정보 |

### 4.2 데이터 영속성 전략 (No-DB, LocalStorage 활용)
- 별도의 DB를 구축하지 않는 대신, 초기 기본 데이터는 `js/data.js`에 자바스크립트 객체/배열로 정의합니다.
- 페이지 로드 시 `localStorage`에 저장된 데이터가 있으면 불러오고, 없으면 `data.js`의 초기값을 `localStorage`에 세팅합니다.
- 수정 페이지(CRUD)나 방명록 작성 시 변경된 데이터를 `localStorage`에 저장(`JSON.stringify`)하므로, **새로고침하거나 페이지를 이동해도 데이터가 유지**됩니다. (발표 시연 중 데이터 초기화를 위한 `Reset Data` 버튼도 관리자 페이지에 배치)

### 4.3 핵심 데이터 구조 (Schema)
```javascript
// js/data.js 기본 구조 예시
const initialMembersData = {
  "1": {
    id: 1,
    name: "팀원1 이름",
    nickname: "Player 1",
    oneLineIntro: "한 줄 자기소개 문구",
    avatar: "../assets/images/member1.png",
    password: "1111", // 멤버별 수정 비밀번호
    contact: {
      phone: "010-0000-0000",
      email: "member1@example.com",
      github: "https://github.com/member1",
      instagram: "https://instagram.com/member1"
    },
    story: [
      { stage: "초등학교", year: "2010", title: "제목", desc: "내용" },
      { stage: "중학교", year: "2016", title: "제목", desc: "내용" },
      { stage: "고등학교", year: "2019", title: "제목", desc: "내용" },
      { stage: "입대 전", year: "2022", title: "제목", desc: "내용" },
      { stage: "현재 (LV UP!)", year: "2026", title: "제목", desc: "내용" }
    ],
    favorites: {
      food: [{ title: "음식1", desc: "설명", img: "..." }],
      music: [{ title: "음악1", desc: "설명", img: "..." }],
      hobby: [{ title: "취미1", desc: "설명", img: "..." }]
    },
    deep: [
      { frontTitle: "MBTI", frontText: "ISTJ", backTitle: "혈액형", backText: "A형" },
      { frontTitle: "강점", frontText: "...", backTitle: "단점", backText: "..." },
      { frontTitle: "고난", frontText: "...", backTitle: "행복한 기억", backText: "..." },
      { frontTitle: "내가 보는 나", frontText: "...", backTitle: "남이 보는 나", backText: "..." }
    ],
    goals: [
      { id: "g1", term: "단기", text: "ICT 기말 과제 A+ 받기", targetDate: "2026-12-20", checked: true },
      { id: "g2", term: "중기", text: "정보처리기사 취득", targetDate: "2027-06-01", checked: false },
      { id: "g3", term: "장기", text: "원하는 IT 기업 취업", targetDate: "2028-12-31", checked: false }
    ],
    futureVision: {
      milestones: {
        "2026": "현재 대학생, 웹 개발 기초 다지기",
        "2030": "주니어 개발자로 첫 프로젝트 리딩",
        "2036": "시니어 ICT 융합 엔지니어"
      },
      businessCard: {
        job: "Senior Software Engineer",
        location: "Seoul / Pangyo",
        routine: "07:00 기상 -> 09:00 출근 -> ...",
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
          { author: "팀원1", content: "방문해 주셔서 감사합니다!", createdAt: "2026-11-29 12:05" }
        ]
      }
    ]
  }
  // "2", "3" 동일 구조
};
```

---

## 5. 협업 및 프로젝트 폴더 구조 (HTML / CSS / JS 분리)

3명의 팀원이 동시에 작업할 때 Git 병합 충돌(Merge Conflict)을 최소화하기 위해 **공통 모듈**과 **페이지별 파일**을 철저히 분리합니다.

```text
MTM-Project/
├── index.html                  # 인트로 로딩 화면 + 메인 캐릭터 선택 페이지
├── README.md                   # 프로젝트 설명 및 실행 방법
├── assets/                     # 이미지, 픽셀 아이콘, 폰트 등 정적 리소스
│   ├── images/
│   └── fonts/
├── pages/                      # 서브 페이지 HTML 모음
│   ├── story.html              # 소개 페이지 (스토리, 좋아하는 것, Deep)
│   ├── future.html             # 미래 설계 페이지 (체크리스트, 10년 후)
│   ├── talk.html               # 소통란 (방명록)
│   ├── admin.html              # 수정 페이지 (숨은 관리자 모드)
│   └── dashboard.html          # 발표 시연용 대시보드
├── css/                        # 스타일시트 분리
│   ├── common.css              # 공통 픽셀 게임 테마, 헤더, 푸터, 버튼 스타일
│   ├── main.css                # 로딩 화면 및 메인 캐릭터 카드 스타일
│   ├── story.css               # 타임라인, 캐러셀, 플립 카드 스타일
│   ├── future.css              # EXP 진행 바, 슬라이더, 명함(프린트 CSS 포함)
│   ├── talk.css                # 채팅/방명록 UI 스타일
│   └── admin.css               # 관리자 패널 및 대시보드 스타일
└── js/                         # 자바스크립트 기능별 분리
    ├── data.js                 # 팀원 3명 초기 데이터 및 LocalStorage CRUD 유틸리티
    ├── common.js               # URL 파라미터 파싱, 공통 헤더/푸터 렌더링, 네비게이션
    ├── main.js                 # 로딩 타이머(setInterval), 카드 호버/블러 이벤트
    ├── story.js                # 타임라인 스크롤, Favorites 탭/슬라이드, Deep 카드 플립
    ├── future.js               # 체크리스트 EXP 계산, D-Day, 연도 슬라이더, 인쇄 이벤트
    ├── talk.js                 # 방명록 DOM 동적 생성, 4대 방어 기능(필터/쿨타임/검증)
    ├── admin.js                # 비밀번호 인증, 입력값 Sanitize, 데이터 수정/삭제/대댓글
    └── dashboard.js            # 팀 전체 통계 계산 및 BOM(navigator/screen) 정보 출력
```

### Git 협업 규칙
1. **브랜치 전략:**
   - `main`: 최종 배포 및 발표 시연용 안정 브랜치 (직접 push 금지)
   - `dev`: 통합 개발 브랜치
   - `feat/페이지명-이름` (예: `feat/main-minjun`, `feat/future-cheolsu`): 각자 담당 기능 개발 후 `dev`로 Pull Request(PR) 생성.
2. **커밋 컨벤션:**
   - `[FEAT]` 새로운 기능 추가 / `[FIX]` 버그 수정 / `[STYLE]` CSS 및 UI 수정 / `[DOCS]` 문서 및 보고서 수정
3. **충돌 방지 원칙:**
   - `common.css`, `data.js`, `common.js`는 초기 세팅 단계에서 팀장이 뼈대를 잡아 `dev`에 올린 뒤, 수정이 필요할 때 팀원 간 사전 공유 후 반영합니다.

---

## 6. 역할 분담 (3인 기준 예시)

| 구분 | 팀원 A (팀장) | 팀원 B | 팀원 C |
| :--- | :--- | :--- | :--- |
| **공통 기획** | 전체 기획, Git 레포지토리 관리, 데이터 구조(`data.js`) 설계 | 전체 기획, 레트로 픽셀 UI/UX 공통 디자인(`common.css`) | 전체 기획, 팀원별 콘텐츠(스토리/취향/미래) 취합 및 검수 |
| **담당 페이지<br>(HTML/CSS/JS)** | 인트로 로딩 + 메인 페이지 (`index.html`),<br>관리자 수정 페이지 (`admin.html`) | 소개 페이지 (`story.html`: 타임라인, 좋아하는 것, Deep 플립 카드) | 미래 설계 페이지 (`future.html`: 체크리스트, 10년 후 명함),<br>소통란 (`talk.html`: 방명록 + 방어기능) |
| **발표/문서** | 발표 대시보드(`dashboard.html`) 연동,<br>최종 zip 패키징 및 제출 | 기말과제 결과보고서 작성 | 기말과제 발표자료(PPT) 제작 |

---

## 7. 발표 정리 및 평가 항목 대비 전략

### 7.1 평가 항목별 어필 포인트 체크리스트
- [ ] **① 주제 및 기획의 적절성:** 3인 자기소개 + 진로 설계(10년 후 미래)를 레트로 RPG 컨셉으로 통일감 있게 기획.
- [ ] **② 웹페이지 구성 및 디자인:** 공통 픽셀 UI 프레임워크(`common.css`)와 직관적인 캐릭터 선택/탭 구조.
- [ ] **③ JavaScript 활용도:** 객체/배열 기반 데이터 관리(`data.js`), 조건문/반복문(금칙어 필터, EXP 계산, 타임라인 렌더링).
- [ ] **④ 동적 기능 구현:** 강의 자료(DOM, 이벤트, BOM)의 핵심 API가 실제 기능으로 동작함을 코드와 함께 직접 설명.
- [ ] **⑤ 기능의 완성도:** 오류 없는 실행, LocalStorage 연동을 통한 데이터 유지, 예외 처리(빈 글/도배/XSS 방어).
- [ ] **⑥ 팀원 역할 분담 및 참여도:** Git 커밋 로그 및 분리된 파일 구조로 각자의 기여도를 명확히 증명.
- [ ] **⑦ 발표 및 결과물 설명:** `주제/목적 → 주요 기능 → 핵심 JS 코드 설명 → 실시간 시연 → 팀원별 역할` 순서 준수.

### 7.2 발표용 대시보드 (`pages/dashboard.html`) 기획
발표 시연 마지막에 프로젝트의 완성도와 JS/BOM 활용도를 한눈에 보여주기 위한 **MTM 관제 대시보드**를 구성합니다.
1. **팀원별 목표 달성률(EXP) 비교 차트:** 3명의 체크리스트 완료 비율을 실시간 계산하여 막대 그래프로 표시.
2. **소통란 활동 통계:** 팀원별 누적 방명록 수, 대댓글 응답률, 차단/숨김 처리된 메시지 수 집계.
3. **클라이언트 시스템 모니터 (BOM 활용):** `navigator`(브라우저/OS/온라인 상태)와 `screen`(해상도/컬러 깊이) 정보를 픽셀 터미널 창 스타일로 실시간 출력.
4. **강의 핵심 기술 적용 현황판:** 본 사이트에 적용된 DOM/Event/BOM 기능 목록과 바로가기 링크를 제공하여 교수님께 기술적 구현도를 직관적으로 어필.