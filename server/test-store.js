// [수업외] Node fs·os(수업 외): 저장소 자동 시험 코드
// file-store · members · data-store 시험 (npm 설치 없이 실행: node test-store.js)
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
check("checkSelf: 본인만 통과, 마스터 거절", members.checkSelf("1", "1111") === true && members.checkSelf("1", "0000") === false && members.checkSelf("1", "2222") === false);
check("마스터는 다른 멤버 페이지도 허용", members.checkOwner("3", "0000") === true);
check("빈 비밀번호 거절", members.checkOwner("1", "") === false);
check("없는 멤버 거절", members.checkOwner("9", "0000") === false);
check("멤버 이름 읽기", members.name("2").length > 0);

// 글자 데이터 저장소 (server/data-store.js)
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

// 백업·복구 (server/backup.js)
{
  const { createBackup } = require("./backup");
  const c2 = Object.assign({}, config, { UPLOAD_DIR: path.join(tmp, "up2") });
  const fs2 = createFileStore(c2);
  const ds2 = createDataStore(path.join(tmp, "data2"), ["1", "2", "3"]);
  const pic = fs2.save("1", "image/png", png).file;
  ds2.saveMember("1", { name: "가", photo: pic.url, list: [{ img: pic.url }] });
  const bk = createBackup(c2, ds2, fs2);
  const zip = bk.build();
  const entries = require("./backup").readZip(zip, 1e9);
  check("백업 zip 에 content.json", entries.has("data/content.json"));
  check("백업 zip 에 uploads 파일", entries.has("uploads/1/" + pic.name));
  check(
    "content.json 에는 경로만",
    !entries.get("data/content.json").toString().includes("base64") &&
      entries.get("data/content.json").toString().includes(pic.url)
  );
  fs2.remove("1", pic.name);
  ds2.saveMember("1", { name: "바뀜" });
  const r = bk.restore(zip);
  check("복구 성공", r.ok === true);
  check("복구: 글자 되돌아옴", ds2.member("1").name === "가");
  check("복구: 파일 되돌아옴", fs2.find("1", pic.name) !== undefined);
  // 멤버 1명 백업: 방명록 제외, 복구해도 방명록은 유지
  ds2.saveMember("1", { name: "가", photo: pic.url, guestbook: [{ id: 1 }], password: "x" });
  const one = bk.build("1");
  const oneFiles = require("./backup").readZip(one, 1e9);
  const oneJson = JSON.parse(oneFiles.get("data/content.json").toString());
  check("멤버 백업: 방명록 제외", oneJson["1"].guestbook === undefined && oneJson["1"].name === "가");
  check("멤버 백업: 사진 포함", oneFiles.has("uploads/1/" + pic.name));
  ds2.saveMember("1", { name: "바뀜", guestbook: [{ id: 2 }, { id: 3 }] });
  check("멤버 복구 성공", bk.restore(one, "1").ok === true);
  check("멤버 복구: 글자 되돌아옴", ds2.member("1").name === "가");
  check("멤버 복구: 방명록 유지", ds2.member("1").guestbook.length === 2);
  check("다른 멤버 zip 거절", Boolean(bk.restore(one, "2").error));
  // uploads 가 빠진 백업은 거절
  const { makeZip } = require("./backup");
  const noUp = makeZip([
    { name: "data/content.json", data: entries.get("data/content.json") }
  ]);
  check("uploads 없는 백업 거절", Boolean(bk.restore(noUp).error));
  const noJson = makeZip([
    { name: "uploads/1/" + pic.name, data: entries.get("uploads/1/" + pic.name) }
  ]);
  check("content.json 없는 백업 거절", Boolean(bk.restore(noJson).error));
  const evil = makeZip([
    { name: "data/content.json", data: Buffer.from("{}") },
    { name: "uploads/1/../../x.txt", data: Buffer.from("x") }
  ]);
  check("경로 공격 zip 거절", Boolean(bk.restore(evil).error));
  check("쓰레기 입력 거절", Boolean(bk.restore(Buffer.from("nope")).error));
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log("\n" + pass + " 통과 / " + fail + " 실패");
process.exit(fail ? 1 : 0);
