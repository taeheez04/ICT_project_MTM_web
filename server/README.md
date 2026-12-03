# MTM 서버 (웹 제공 + 글자 저장 + 사진·음악 + 방명록 실시간 알림)

DB(Firebase)는 쓰지 않습니다.
글자(소개·목표·명함·방명록 글)는 `server/data/mtmData.json` 한 파일에,
**사진·음악 파일은** `uploads/<멤버번호>/` 폴더에 저장합니다.
(파일에는 주소 `/uploads/1/...` 만 적힙니다. 두 폴더 모두 git 에는 올라가지 않습니다.)
기본값(처음 내용)은 `common/data.js` 의 값이고, 저장한 적이 없으면 그 값으로 시작합니다.

## 실행

```bash
# 프로젝트 맨 위 폴더에서 (server 폴더로 들어갈 필요 없음)
npm install      # 처음 한 번 (express, body-parser, morgan, multer, socket.io)
npm start        # → http://localhost:5000
```

브라우저에서 **http://localhost:5000** 으로 웹 전체를 엽니다.

## 다른 컴퓨터에서 접속하기 (같은 와이파이·공유기)

1. 서버 컴퓨터에서 `npm start` → 화면에 `다른 컴퓨터 : http://192.168.x.x:5000` 이 나옴
   (안 나오면 Windows `ipconfig` / Mac `ipconfig getifaddr en0` 으로 IPv4 주소 확인)
2. 처음 실행할 때 Windows 방화벽 창이 뜨면 **"개인 네트워크" 허용**
   (놓쳤다면: Windows 보안 → 방화벽 → 앱 허용에서 Node.js 체크)
3. 다른 컴퓨터·휴대폰 브라우저에서 `http://192.168.x.x:5000` 접속
4. 서버 컴퓨터는 켜 둔 채로(절전 끄기), 같은 와이파이에 있어야 합니다.
   학교 와이파이는 기기끼리 접속을 막아 둔 경우가 많아 **휴대폰 핫스팟**에 모두 연결하면 확실합니다.

- 사진·음악 주소는 base 에 `/uploads/1/...` **경로만** 저장하므로, 어느 컴퓨터에서 열어도
  그 컴퓨터가 접속한 서버(192.168.x.x:5000)에서 파일을 받아 옵니다.
- 와이파이가 다른 곳(집 ↔ 학교)에서도 보려면 서버를 인터넷에 올려야 합니다
  (예: Render 같은 배포 서비스, 또는 ngrok 같은 터널). 이번 과제 범위 밖입니다.
(index.html 을 파일로 직접 열면 파일·실시간 기능은 꺼지고 나머지는 그대로 동작)

시험: `npm test` (파일·글자 저장소·비밀번호 확인, 설치 없이도 실행됨)

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `app.js` | Express 서버: 미들웨어, REST API, socket.io |
| `file-store.js` | 파일 저장·목록·찾기·삭제 (폴더를 읽어서 목록 생성) |
| `data-store.js` | 글자 데이터를 `data/mtmData.json` 에 저장·읽기 (임시 파일 후 이름 바꾸기) |
| `members.js` | `common/data.js` 의 비밀번호·이름을 그대로 읽어 주인 확인 |
| `config.js` | 포트(5000), 최대 크기(10MB), 받을 수 있는 파일 종류 |
| `test-store.js` | 저장소 시험 |

## REST API

| 메서드 | 주소 | 하는 일 | 쓰는 값 |
| --- | --- | --- | --- |
| GET | `/api/health` | 서버 켜짐 확인 | — |
| GET | `/api/files?member=1&kind=audio` | 목록 (kind 생략 시 전체) | `req.query` |
| GET | `/api/files/:member/:name` | 파일 1개 정보 (없으면 404) | `req.params` |
| POST | `/api/files` | 업로드 방법 1: JSON `{member, password, data}` (사진) | `req.body` + body-parser |
| POST | `/api/files/upload` | 업로드 방법 2: 폼 `member, password, file` (음악) | `req.file` + multer |
| DELETE | `/api/files/:member/:name` | 삭제 (요청에 따라 비밀번호 검사 없음) | `req.params` |
| GET | `/api/data` · `/api/data/:id` | 저장된 글자 데이터 전체·1명 (없으면 null) | `req.params` |
| PUT | `/api/data/:id` | 1명의 글자 데이터 통째로 저장 (비밀번호 항목은 버림) | `req.body` |
| GET | `/uploads/1/...` | 파일 자체 | express.static |

- 업로드는 **페이지 주인 비밀번호(1111/2222/3333)** 와 **마스터(0000, 모든 페이지)** 가 통과합니다.
- 관리자에서 등록하는 곳: 프로필 "사진 올리기"(메인 카드), 스토리 단계 "사진 올리기"
  (소개 타임라인), 좋아하는 것 "자료 올리기"(소개 카드의 사진·음악).
- 사진은 올리기 전에 **편집 창**(자르기·확대·회전)을 거쳐 JPEG 로 보냅니다.
- 서버가 닫혀 있으면 관리자의 올리기 버튼이 모두 "⚠ 서버 닫힘 (503)" 으로 막힙니다.
- 사진 jpg·png·gif·webp, 음악 mp3·m4a·wav·ogg, 10MB 이하.
- 응답 코드: 201 업로드 성공, 400 잘못된 값, 403 비밀번호 틀림, 404 없음, 413 너무 큼.

## socket.io 이벤트 (방명록 후기 승인)

수업 실습 구조 그대로: 클라이언트 emit → 서버 on → 서버 emit → 클라이언트 on

| 보내는 쪽 | 이벤트 | 받는 쪽 | 결과 |
| --- | --- | --- | --- |
| 소통란·관리자 | `join` `{room}` | 서버 | 방 입장 (`talk-1`, `admin-1` …) |
| 소통란(방문자 글 등록) | `guestbook:new` | 서버 → `admin-N` 방 `guestbook:pending` | 주인 관리자 화면에 "새 후기 도착" |
| 관리자(수락·저장) | `guestbook:changed` | 서버 → `talk-N` 방 `guestbook:refresh` | 소통란이 새로고침 없이 목록 갱신 |
| 서버(업로드·삭제) | `files:changed` | `admin-N` 방 | 관리자 파일 목록 갱신 |

## 주의

- 삭제는 요청대로 비밀번호를 묻지 않으므로, 서버 주소를 아는 사람은 삭제 요청을 보낼 수 있습니다.
  발표 PC 안에서만 쓰는 전제입니다. 실제 서비스라면 삭제에도 인증이 필요합니다.
- 글자 저장(PUT)도 누구나 보낼 수 있습니다(방문자가 후기를 남기기 때문). 발표 PC 안에서 쓰는 전제입니다.
- `data/mtmData.json` 을 지우면 `common/data.js` 의 기본값으로 돌아갑니다.
- `uploads/` 안의 파일은 git 에 올라가지 않습니다(.gitignore). 제출 zip 에 사진을 넣으려면
  `common/img/` 에 파일을 넣고 경로로 적는 방법도 있습니다.

## Spotify 음악 연동 (좋아하는 음악 칸)

관리자 화면 → 좋아하는 것 → 🎵 음악 → **🎧 Spotify에서 찾기** 로 곡을 검색·선택하면 소개 페이지에
▶ 재생 / ■ 정지 버튼이 생깁니다. 검색은 이 서버가 대신 Spotify 에 물어보고(키는 서버에만 보관),
재생은 Spotify 공식 임베드 플레이어를 씁니다(로그인 안 하면 30초 미리듣기, Spotify 로그인 시 전곡).

### 키 설정 (한 번만, 키는 git 에 올리지 마세요)
1. https://developer.spotify.com/dashboard 에서 Spotify 계정으로 로그인 → **Create app**
   (App name 자유, Redirect URI 는 `http://127.0.0.1:5000/callback` 아무거나, API 는 **Web API** 체크)
2. 앱 **Settings** 에서 **Client ID** 와 **Client secret** 확인
3. `server/spotify-keys.example.json` 을 `server/spotify-keys.json` 으로 복사해 두 값을 적기
   (또는 환경변수 `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`)
4. `npm start` 다시 실행

- Spotify 정책상 개발 모드 앱은 앱을 만든 계정이 Premium 이어야 검색이 동작합니다.
- 검색 API 는 한 번에 최대 10곡이라 "더 보기" 로 이어서 봅니다.
- '장르별 탐색'은 Spotify 공식 차트가 아니라 장르·연도 검색 결과입니다
  (공식 차트 플레이리스트는 현재 API 로 곡 목록을 읽을 수 없어요).
- 저장 형태: `favorites.music[].spotify = { id, name, artist, img }`

### 서버·키·인터넷 없이 화면만 확인하기 (데모 모드)

서버가 꺼져 있거나 키가 없어도 화면 동작은 볼 수 있어요. (Windows 기준)
1. 폴더에서 `admin\hideonweb.html` 을 더블클릭(크롬/엣지) → 비밀번호 `1111`(1번 멤버) 입력
2. 좋아하는 것 → 🎵 음악 → **🎧 Spotify에서 찾기** → 샘플 곡 8개 중 검색 또는 장르 버튼 → **선택** → 맨 아래 저장
3. `introduce\introduce.html` 을 더블클릭 → 🎵 음악 탭 → **▶ 재생 / ■ 정지** 버튼과 진행 막대 확인
   (인터넷이 없으면 소리는 나지 않는 데모 재생기가, 인터넷이 되면 진짜 Spotify 플레이어가 나와요)

파일로 열면 데이터는 그 브라우저(localStorage)에만 저장돼요. 서버를 켜고(`npm install` 후 `npm start`,
http://localhost:5000) 키를 넣으면 진짜 검색으로 자동 전환돼요.
