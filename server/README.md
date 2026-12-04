# MTM 서버 (웹 제공 + 글자 저장 + 사진·음악 + 방명록 실시간 알림)

DB(Firebase)는 쓰지 않습니다.
글자(소개·목표·편지·방명록 글)는 `server/data/content.json` 한 파일에,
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

- 사진·음악 주소는 데이터에 `/uploads/1/...` **경로만** 저장하므로, 어느 컴퓨터에서 열어도
  그 컴퓨터가 접속한 서버(192.168.x.x:5000)에서 파일을 받아 옵니다.
- 와이파이가 다른 곳(집 ↔ 학교)에서도 보려면 서버를 인터넷에 올려야 합니다
  (예: Render 같은 배포 서비스, 또는 ngrok 같은 터널). 이번 과제 범위 밖입니다.

(서버를 켜지 않으면 웹이 연결되지 않습니다. 파일로 직접 열어도 동작하지 않습니다)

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
| POST | `/api/files` | 업로드 방법 1: JSON `{member, password, data}` (프로필·좋아하는 것 사진) | `req.body` + body-parser |
| POST | `/api/files/upload` | 업로드 방법 2: 폼 `member, password, file` (스토리 사진·음악) | `req.file` + multer |
| DELETE | `/api/files/:member/:name` | 삭제 (요청에 따라 비밀번호 검사 없음) | `req.params` |
| GET | `/api/data` · `/api/data/:id` | 저장된 글자 데이터 전체·1명 (없으면 null) | `req.params` |
| PUT | `/api/data/:id` | 1명의 글자 데이터 통째로 저장 (비밀번호 항목은 버림) | `req.body` |
| GET | `/uploads/1/...` | 파일 자체 | express.static |
| GET | `/api/backup?member=1` | 백업 zip (`data/content.json` + `uploads/…`). member 지정 = 그 멤버 본인 비밀번호만, 생략 = 전체 3명(마스터만). 헤더 `x-password` | `req.query` |
| POST | `/api/restore?member=1` | 복구: 본문이 백업 zip. JSON 과 uploads 파일이 둘 다 있어야 함 | express.raw |

- 업로드는 **페이지 주인 비밀번호(1111/2222/3333)** 와 **마스터(0000, 모든 페이지)** 가 통과합니다.
- 관리자에서 등록하는 곳: 프로필 "사진 올리기"(메인 카드), 스토리 단계 "사진 올리기"
  (소개 타임라인), 좋아하는 것 "자료 올리기"(소개 카드의 사진·음악).
- 프로필·좋아하는 것 사진은 **편집 창**(정사각형 자르기)을 거쳐 JPEG 로, 스토리 사진은 원본 그대로 보냅니다.
- 서버가 꺼져 있으면 웹이 연결되지 않습니다. 관리자의 올리기 버튼은 서버가 켜진 뒤에 사용합니다.
- 사진 jpg·png·gif·webp, 음악 mp3·m4a·wav·ogg, 10MB 이하.
- 응답 코드: 201 업로드 성공, 400 잘못된 값, 403 비밀번호 틀림, 404 없음, 413 너무 큼, 500 서버 오류(처리 중 예상 못 한 오류).

## 백업·복구

- 글자는 `data/content.json`, 사진·음악은 `uploads/` 폴더. JSON 에는 `/uploads/1/파일명` **경로만** 들어갑니다
  (글자 저장 때 `data:…base64` 가 섞여 있으면 서버가 파일로 빼내 경로로 바꿉니다).
- 관리자의 "백업 · 내보내기 / 가져오기" 가 이 zip 을 씁니다. 본인 비밀번호로 들어가면 자기 내용만(방명록·비밀번호 제외),
  마스터(0000)로 들어가면 전체 3명(방명록 포함)만 내보내고 가져옵니다. 서버도 같은 규칙으로 검사합니다(마스터는 멤버 단위 요청 거절). 멤버 가져오기는 방명록을 그대로 둡니다.
- 복구는 zip 에 `data/content.json` 이 있고 **JSON 이 가리키는 파일이 `uploads/` 에 모두 있어야** 진행됩니다.
  하나라도 없으면 400 으로 거절하고 서버 파일은 그대로 둡니다. 예전 `mtmData.json` 은 처음 실행 때 `content.json` 으로 이름이 바뀝니다.

## socket.io 이벤트 (방명록 글 수락)

수업 실습 구조 그대로: 클라이언트 emit → 서버 on → 서버 emit → 클라이언트 on

| 보내는 쪽 | 이벤트 | 받는 쪽 | 결과 |
| --- | --- | --- | --- |
| 소통란·관리자 | `join` `{room}` | 서버 | 방 입장 (`talk-1`, `admin-1` …) |
| 소통란(방문자 글 등록) | `guestbook:new` | 서버 → `admin-N` 방 `guestbook:pending` | 주인 관리자 화면에 "새 글 도착" |
| 관리자(수락·저장) | `guestbook:changed` | 서버 → `talk-N` 방 `guestbook:refresh` | 소통란이 새로고침 없이 목록 갱신 |
| 서버(업로드·삭제) | `files:changed` | `admin-N` 방 | 관리자 파일 목록 갱신 |

## 주의

- 삭제는 요청대로 비밀번호를 묻지 않으므로, 서버 주소를 아는 사람은 삭제 요청을 보낼 수 있습니다.
  발표 PC 안에서만 쓰는 전제입니다. 실제 서비스라면 삭제에도 인증이 필요합니다.
- 글자 저장(PUT)도 누구나 보낼 수 있습니다(방문자가 글을 남기기 때문). 발표 PC 안에서 쓰는 전제입니다.
- `data/content.json` 을 지우면 `common/data.js` 의 기본값으로 돌아갑니다.
- `uploads/` 안의 파일은 git 에 올라가지 않습니다(.gitignore). 제출 zip 에 사진을 넣으려면
  `common/img/` 폴더를 만들어 파일을 넣고 경로로 적는 방법도 있습니다.
