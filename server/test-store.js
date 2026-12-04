// [수업외] Node fs·os(수업 외): 저장소 자동 시험 코드
// [AI] file-store · members · data-store 시험 (npm 설치 없이 실행: node test-store.js)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createFileStore } = require("./file-store");
const { createMembers } = require("./members");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mtm-"));
const config = Object.assign({}, require("./config"), { UPLOAD_DIR: tmp });
const store = createFileStore(config);
let pass = 0;
let fail = 0;
function check(name, ok) {
  console.log((ok ? "PASS " : "FAIL ") + name);
  ok ? pass++ : fail++;
}

const png = Buffer.from("89504e470d0a1a0a", "hex");
const a = store.save("1", "image/png", png);
check(
  "사진 저장",
  a.file && a.file.kind === "image" && a.file.url.startsWith("/uploads/1/")
);
const b = store.save("1", "audio/mpeg", Buffer.from("ID3abc"));
check(
  "음악 저장",
  b.file && b.file.kind === "audio" && b.file.name.endsWith(".mp3")
);
check("목록 2개", store.list("1").length === 2);
check("종류 필터(filter)", store.list("1", "audio").length === 1);
check("1개 찾기(find)", store.find("1", a.file.name).size === png.length);
check("없는 파일 find → undefined", store.find("1", "nope.jpg") === undefined);
check("허용 안 된 종류 거절", Boolean(store.save("1", "text/html", png).error));
check(
  "빈 파일 거절",
  Boolean(store.save("1", "image/png", Buffer.alloc(0)).error)
);
const big = Buffer.alloc(config.MAX_MB * 1024 * 1024 + 1);
check("용량 초과 거절", Boolean(store.save("1", "image/png", big).error));
check("잘못된 멤버 파일 저장 거절", Boolean(store.save("9", "image/png", png).error));
check("경로 공격 삭제 막기", store.remove("1", "../config.js") === false);
check("삭제", store.remove("1", a.file.name) === true);
check("삭제 후 1개", store.list("1").length === 1);
check("없는 파일 삭제 false", store.remove("1", a.file.name) === false);

const members = createMembers(path.join(__dirname, ".."));
check("주인 비밀번호 확인", members.checkOwner("1", "1111") === true);
check("다른 멤버 비밀번호 거절", members.checkOwner("1", "2222") === false);
check("마스터 비밀번호 허용(모든 권한)", members.checkOwner("1", "0000") === true);
check("마스터는 다른 멤버 페이지도 허용", members.checkOwner("3", "0000") === true);
check("빈 비밀번호 거절", members.checkOwner("1", "") === false);
check("없는 멤버 거절", members.checkOwner("9", "0000") === false);
check("멤버 이름 읽기", members.name("2").length > 0);

// [AI] 글자 데이터 저장소 (server/data-store.js)
const { createDataStore } = require("./data-store");
const ds = createDataStore(path.join(tmp, "data"), ["1", "2", "3"]);
check("저장 전 전체는 null", ds.all() === null);
check("저장 전 멤버는 null", ds.member("1") === null);
check(
  "멤버 저장",
  ds.saveMember("1", { name: "가", password: "x", guestbook: [] }) === true
);
check("비밀번호는 저장 안 함", ds.member("1").password === undefined);
check("저장한 내용 읽기", ds.member("1").name === "가");
check("전체 읽기", Object.keys(ds.all()).join() === "1");
check("다른 멤버는 그대로 null", ds.member("2") === null);
check("잘못된 멤버 저장 거절", ds.saveMember("9", { a: 1 }) === false);
check("객체가 아니면 거절", ds.saveMember("1", [1]) === false);

fs.rmSync(tmp, { recursive: true, force: true });
console.log("\n" + pass + " 통과 / " + fail + " 실패");
process.exit(fail ? 1 : 0);
