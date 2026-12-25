// Each test covers a hole that used to be open.
const {test, before, after, beforeEach} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {start, stop, request, seed, models, storage, emails, PASSWORD} = require("./helpers/server");

let s;
before(start);
after(stop);
beforeEach(async () => { s = await seed(); });

const status = async (expected, ...args) => {
    const response = await request(...args);
    assert.equal(response.status, expected, `${args[0]} ${args[1]} -> ${response.text}`);
    return response;
};
const studentLogin = {universityEmail: "alice@example.test", universityId: "alice", password: PASSWORD};

test("secrets, tokens and connection strings are never logged", () => {
    const files = (dir) => fs.readdirSync(dir, {withFileTypes: true}).flatMap((entry) =>
        entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
    for (const file of ["src", "scripts"].flatMap((dir) => files(path.join(__dirname, "..", dir)))) {
        assert.doesNotMatch(fs.readFileSync(file, "utf8"),
            /console\.\w+\([^)]*(SECRET|MONGO_URI|_KEY|verificationLink|resetLink)/, file);
    }
});

test("password hashes never leave the API", async () => {
    const {staff, root, alice} = s.tokens;
    const responses = [
        await status(200, "POST", "/auth/login", {body: studentLogin}),
        await status(200, "GET", "/students", {token: staff}),
        await status(200, "GET", `/students/${s.alice._id}`, {token: staff}),
        await status(200, "GET", "/students/me", {token: alice}),
        await status(200, "GET", "/admins", {token: root})
    ];
    for (const {text} of responses) assert.doesNotMatch(text, /passwordHash|\$2b\$/);
});

test("a demoted super admin loses their powers immediately", async () => {
    await models.Admin.findByIdAndUpdate(s.root._id, {role: "admin"});
    await status(403, "GET", "/admins", {token: s.tokens.root});
});

test("a deleted admin is locked out immediately", async () => {
    await models.Admin.findByIdAndDelete(s.staff._id);
    await status(401, "GET", "/students", {token: s.tokens.staff});
});

test("a suspended student is locked out immediately", async () => {
    await models.Student.findByIdAndUpdate(s.alice._id, {status: "SUSPENDED"});
    await status(403, "GET", "/students/me", {token: s.tokens.alice});
    await status(403, "GET", `/materials/${s.csApproved._id}/access`, {token: s.tokens.alice});
});

test("students cannot list materials of courses they are not in", async () => {
    await status(200, "GET", `/materials/course/${s.csCourse._id}`, {token: s.tokens.alice});
    await status(403, "GET", `/materials/course/${s.mathCourse._id}`, {token: s.tokens.alice});
    await status(403, "GET", `/materials/course/${s.csYear2._id}`, {token: s.tokens.alice});
    await status(403, "GET", `/courses/${s.csYear2._id}/materials`, {token: s.tokens.alice});
    await status(403, "GET", `/materials/course/${s.mathCourse._id}/pending`, {token: s.tokens.mod});
});

test("listings do not expose other people's email addresses", async () => {
    for (const url of [`/materials/course/${s.csCourse._id}`, `/courses/${s.csCourse._id}/materials`,
        `/announcementCourses/course/${s.csCourse._id}`]) {
        assert.doesNotMatch((await status(200, "GET", url, {token: s.tokens.alice})).text, /@example\.test/, url);
    }
});

test("announcement images cannot point at other files", async () => {
    const {mod} = s.tokens;
    const body = {title: "T", content: "C", courseId: s.csCourse._id};
    const url = `/announcementCourses/${s.announcement._id}`;
    for (const imagePath of [s.mathPending.storagePath, "announcement-images/../uploads/x.pdf", {$ne: 1}]) {
        await status(400, "POST", "/announcementCourses", {token: mod, body: {...body, imagePath}});
        await status(400, "PUT", url, {token: mod, body: {imagePath}});
    }
    // Another announcement's image: deleting this one would delete theirs too.
    await status(400, "POST", "/announcementCourses", {token: mod, body: {...body, imagePath: s.announcement.imagePath}});
    await status(200, "PUT", url, {token: mod, body: {imagePath: s.announcement.imagePath}});
    assert.deepEqual(storage.removed, []);
});

test("materials cannot claim someone else's file", async () => {
    for (const storagePath of [s.csPending.storagePath, "uploads/../announcement-images/x.png", "uploads/x.pdf"]) {
        await status(400, "POST", "/materials", {token: s.tokens.alice, body: {title: "T", courseId: s.csCourse._id, storagePath}});
    }
});

test("only posters can upload announcement images, and only images", async () => {
    const url = (type, name = "a.png") => `/announcementCourses/image-upload-signature?filename=${name}&mimeType=${type}&fileSize=10`;
    await status(403, "GET", url("image/png"), {token: s.tokens.alice});
    await status(400, "GET", url("text/html"), {token: s.tokens.mod});
    await status(400, "GET", url("image/svg%2Bxml"), {token: s.tokens.mod});
    await status(200, "GET", url("image/png"), {token: s.tokens.mod});
});

test("upload paths cannot be steered by the file name", async () => {
    const {body} = await status(200, "GET", "/materials/upload-signature?filename=a.b%2F..%2F..%2Fevil&mimeType=application/pdf&fileSize=10", {token: s.tokens.alice});
    assert.match(body.storagePath, /^uploads\/[0-9a-f-]{36}(\.[a-z0-9]+)?$/);
});

test("admin login locks after repeated failures and is rate limited", async () => {
    const attempt = (password, ip) => request("POST", "/admin/login", {body: {username: "root", password}, ip});
    for (let i = 0; i < 5; i++) assert.equal((await attempt("wrong")).status, 400);
    assert.equal((await attempt(PASSWORD)).status, 423);
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await request("POST", "/admin/login", {body: {username: "ghost", password: "x"}, ip: "10.9.9.9"})).status);
    assert.equal(codes.at(-1), 429);
});

test("email-sending and lookup endpoints are rate limited", async () => {
    for (const [url, body] of [["/auth/forgot-password", {universityEmail: "nobody@example.test"}],
        ["/students/email-by-university-id", {universityId: "ghost"}]]) {
        const codes = [];
        for (let i = 0; i < 12; i++) codes.push((await request("POST", url, {body, ip: "10.9.9.8"})).status);
        assert.equal(codes.at(-1), 429, url);
    }
});

test("logins reject query objects", async () => {
    await status(400, "POST", "/admin/login", {body: {username: {$ne: null}, password: PASSWORD}});
    await status(400, "POST", "/auth/login", {body: {...studentLogin, universityEmail: {$ne: null}}});
    await status(400, "POST", "/students/email-by-university-id", {body: {universityId: {$ne: null}}});
});

test("a password reset link works only once", async () => {
    await status(200, "POST", "/auth/forgot-password", {body: {universityEmail: "alice@example.test"}});
    const token = new URL(emails[0].link).searchParams.get("token");
    await status(200, "POST", "/auth/reset-password", {body: {token, password: "first-new-pass"}});
    await status(400, "POST", "/auth/reset-password", {body: {token, password: "second-new-pass"}});
});

test("errors do not leak internals", async () => {
    const bad = await status(400, "GET", "/students/not-an-id", {token: s.tokens.staff});
    assert.doesNotMatch(bad.text, /Cast|ObjectId/);
});
