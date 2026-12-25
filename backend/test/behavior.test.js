// What each role can do today. These must keep passing through any refactor.
const {test, before, after, beforeEach} = require("node:test");
const assert = require("node:assert/strict");
const {start, stop, request, seed, models, storage, emails, PASSWORD} = require("./helpers/server");

let s;
before(start);
after(stop);
beforeEach(async () => { s = await seed(); });

const status = async (expected, ...args) => {
    const response = await request(...args);
    assert.equal(response.status, expected, `${args[0]} ${args[1]} -> ${response.text}`);
    return response.body;
};

test("student login works and wrong passwords lock the account", async () => {
    const body = {universityEmail: "alice@example.test", universityId: "alice", password: PASSWORD};
    const login = await status(200, "POST", "/auth/login", {body});
    assert.ok(login.accessToken);
    assert.equal(login.user.universityId, "alice");
    for (let i = 0; i < 5; i++) await status(401, "POST", "/auth/login", {body: {...body, password: "wrong-one"}});
    await status(423, "POST", "/auth/login", {body});
});

test("admin login works", async () => {
    const login = await status(200, "POST", "/admin/login", {body: {username: "root", password: PASSWORD}});
    assert.equal(login.admin.role, "super_admin");
    await status(400, "POST", "/admin/login", {body: {username: "root", password: "nope"}});
    await status(400, "POST", "/admin/login", {body: {username: "ghost", password: "nope"}});
});

test("register then verify email", async () => {
    await models.OfficialStudent.create({
        universityId: "new1", universityEmail: "new1@example.test", name: "New", faculty: s.faculty._id,
        major: s.cs._id, academicYear: 1, calendarYear: 2026
    });
    const body = {universityEmail: "new1@example.test", universityId: "new1", password: "longenough", confirmPassword: "longenough"};
    await status(403, "POST", "/auth/register", {body: {...body, universityId: "other", universityEmail: "x@example.test"}});
    await status(201, "POST", "/auth/register", {body});
    const token = new URL(emails[0].link).searchParams.get("token");
    await status(200, "POST", "/auth/verify-email", {body: {token}});
    await status(200, "POST", "/auth/login", {body});
});

test("password reset works", async () => {
    await status(200, "POST", "/auth/forgot-password", {body: {universityEmail: "nobody@example.test"}});
    assert.equal(emails.length, 0);
    await status(200, "POST", "/auth/forgot-password", {body: {universityEmail: "alice@example.test"}});
    const token = new URL(emails[0].link).searchParams.get("token");
    await status(200, "POST", "/auth/reset-password", {body: {token, password: "brand-new-pass"}});
    await status(200, "POST", "/auth/login", {body: {universityEmail: "alice@example.test", universityId: "alice", password: "brand-new-pass"}});
});

test("super admin manages admins, normal admins cannot", async () => {
    const {root, staff, alice} = s.tokens;
    const body = {username: "a3", email: "a3@example.test", fullName: "A3", password: "longenough"};
    await status(403, "POST", "/admins", {token: staff, body});
    await status(403, "GET", "/admins", {token: staff});
    await status(403, "GET", `/admins/${s.root._id}`, {token: staff});
    await status(403, "DELETE", `/admins/${s.root._id}`, {token: staff});
    await status(403, "GET", "/admins", {token: alice});
    await status(401, "GET", "/admins");
    const created = await status(201, "POST", "/admins", {token: root, body});
    assert.equal(created.admin.role, "admin");
    assert.ok(created.admin.id);
    await status(400, "POST", "/admins", {token: root, body});
    assert.equal((await status(200, "GET", "/admins", {token: root})).length, 3);
    await status(200, "DELETE", `/admins/${created.admin.id}`, {token: root});
    await status(403, "DELETE", `/admins/${s.root._id}`, {token: root});
});

test("admin role rules", async () => {
    const {root, staff} = s.tokens;
    await status(200, "PUT", `/admins/${s.staff._id}`, {token: staff, body: {fullName: "Renamed"}});
    await status(403, "PUT", `/admins/${s.staff._id}`, {token: staff, body: {role: "super_admin"}});
    await status(403, "PUT", `/admins/${s.root._id}`, {token: staff, body: {fullName: "Hacked"}});
    await status(403, "PUT", `/admins/${s.root._id}`, {token: root, body: {role: "admin"}});
    const updated = await status(200, "PUT", `/admins/${s.staff._id}`, {token: root, body: {role: "super_admin"}});
    assert.equal(updated.admin.role, "super_admin");
    assert.equal((await status(200, "GET", "/admins/me", {token: staff})).fullName, "Renamed");
});

test("admins and students change their own passwords", async () => {
    const body = {oldPassword: PASSWORD, newPassword: "another-pass"};
    await status(400, "PUT", "/admin/update-password", {token: s.tokens.staff, body: {...body, oldPassword: "bad"}});
    await status(200, "PUT", "/admin/update-password", {token: s.tokens.staff, body});
    await status(200, "POST", "/admin/login", {body: {username: "staff", password: "another-pass"}});
    await status(400, "PUT", "/students/me/password", {token: s.tokens.alice, body: {...body, newPassword: PASSWORD}});
    await status(200, "PUT", "/students/me/password", {token: s.tokens.alice, body});
});

test("only a super admin resets student passwords", async () => {
    const url = `/students/${s.alice._id}/password-by-super-admin`;
    const body = {superAdminPassword: PASSWORD, newPassword: "reset-by-root"};
    await status(403, "PUT", url, {token: s.tokens.staff, body});
    await status(400, "PUT", url, {token: s.tokens.root, body: {...body, superAdminPassword: "bad"}});
    await status(200, "PUT", url, {token: s.tokens.root, body});
    await status(200, "POST", "/auth/login", {body: {universityEmail: "alice@example.test", universityId: "alice", password: "reset-by-root"}});
});

test("admins manage students", async () => {
    const {staff, alice} = s.tokens;
    await status(403, "GET", "/students", {token: alice});
    assert.equal((await status(200, "GET", "/students", {token: staff})).length, 3);
    const body = {
        universityId: "s9", universityEmail: "S9@example.test", name: "S9", faculty: s.faculty._id, major: s.cs._id,
        academicYear: 1, calendarYear: 2026, password: "longenough"
    };
    const created = await status(201, "POST", "/students", {token: staff, body});
    assert.equal(created.student.universityEmail, "s9@example.test");
    assert.equal(created.student.major.name, "CS");
    await status(409, "POST", "/students", {token: staff, body});
    const url = `/students/${created.student._id}`;
    assert.equal((await status(200, "PUT", url, {token: staff, body: {...body, name: "New", role: "MODERATOR"}})).role, "MODERATOR");
    assert.equal((await status(200, "GET", url, {token: staff})).name, "New");
    await status(200, "DELETE", url, {token: staff});
    await status(404, "GET", url, {token: staff});
    assert.equal((await status(200, "GET", "/students/me", {token: alice})).faculty.name, "Science");
    assert.match((await status(200, "POST", "/students/email-by-university-id", {body: {universityId: "alice"}})).email, /^al\*+ce@|^a\*+e@/);
});

test("faculty, major and course management", async () => {
    const {staff, alice, bob} = s.tokens;
    await status(403, "POST", "/faculties", {token: alice, body: {name: "X", code: "X"}});
    const faculty = await status(201, "POST", "/faculties", {token: staff, body: {name: "Arts", code: "ART"}});
    await status(409, "POST", "/faculties", {token: staff, body: {name: "Arts", code: "A2"}});
    await status(409, "POST", "/faculties", {token: staff, body: {name: "A2", code: "ART"}});
    await status(400, "PUT", `/faculties/${faculty._id}`, {token: staff, body: {name: "Science", code: "ART"}});
    await status(200, "PUT", `/faculties/${faculty._id}`, {token: staff, body: {name: "Arts2", code: "ART"}});
    assert.equal((await status(200, "GET", "/faculties", {token: alice})).length, 2);
    await status(409, "DELETE", `/faculties/${s.faculty._id}`, {token: staff});
    await status(200, "DELETE", `/faculties/${faculty._id}`, {token: staff});

    const major = await status(201, "POST", "/majors", {token: staff, body: {name: "Bio", code: "BIO", faculty: s.faculty._id}});
    await status(409, "POST", "/majors", {token: staff, body: {name: "Bio", code: "B2", faculty: s.faculty._id}});
    await status(409, "PUT", `/majors/${major._id}`, {token: staff, body: {name: "Bio", code: "CS", faculty: s.faculty._id}});
    await status(200, "PUT", `/majors/${major._id}`, {token: staff, body: {name: "Biology", code: "BIO", faculty: s.faculty._id}});
    assert.equal((await status(200, "GET", "/majors", {token: staff})).find((m) => m.code === "CS").courseCount, 2);
    assert.equal((await status(200, "GET", `/majors/${s.cs._id}`, {token: alice})).courses.length, 2);
    await status(403, "GET", `/majors/${s.cs._id}`, {token: bob});
    await status(400, "DELETE", `/majors/${s.cs._id}`, {token: staff});
    await status(200, "DELETE", `/majors/${major._id}`, {token: staff});

    const body = {name: "CS3", code: "CS3", credits: 3, major: s.cs._id, academicYear: 3, calendarYear: 2026, semester: "SEM1"};
    const {course} = await status(201, "POST", "/courses", {token: staff, body});
    await status(409, "POST", "/courses", {token: staff, body});
    await status(409, "PUT", `/courses/${course._id}`, {token: staff, body: {...body, code: "CS1"}});
    await status(200, "PUT", `/courses/${course._id}`, {token: staff, body: {...body, name: "CS3b"}});
    assert.equal((await status(200, "GET", "/courses/all", {token: staff})).length, 4);
    assert.equal((await status(200, "GET", `/courses?major=${s.cs._id}&academicYear=3`, {token: staff})).length, 1);
    assert.equal((await status(200, "GET", "/courses/my-major", {token: alice})).length, 1);
    assert.equal((await status(200, "GET", `/courses/by-major/${s.cs._id}`, {token: alice})).length, 3);
    await status(403, "GET", `/courses/by-major/${s.cs._id}`, {token: bob});
    await status(403, "GET", `/courses/${s.csCourse._id}`, {token: bob});
    await status(400, "DELETE", `/courses/${s.csCourse._id}`, {token: staff});
    await status(200, "DELETE", `/courses/${course._id}`, {token: staff});
    assert.equal((await status(200, "GET", "/dashboard", {token: alice})).courses.list.length, 1);
});

test("uploading, reviewing and opening materials", async () => {
    const {alice, mod, bob, staff} = s.tokens;
    const upload = async (token, courseId, expected = 201) => {
        const {storagePath} = await status(200, "GET", "/materials/upload-signature?filename=a.pdf&mimeType=application/pdf&fileSize=10", {token});
        return status(expected, "POST", "/materials", {token, body: {title: "T", courseId, storagePath, mimeType: "application/pdf"}});
    };
    await status(400, "GET", "/materials/upload-signature?filename=a.exe&mimeType=application/x-msdownload&fileSize=10", {token: alice});
    const {material} = await upload(alice, s.csCourse._id);
    assert.equal(material.approvalStatus, "PENDING");
    assert.equal((await upload(mod, s.csCourse._id)).material.approvalStatus, "APPROVED");
    assert.equal((await upload(staff, s.mathCourse._id)).material.approvalStatus, "APPROVED");
    await upload(alice, s.mathCourse._id, 403);

    await status(403, "GET", `/materials/${material._id}/access`, {token: alice});
    await status(403, "PUT", `/materials/${material._id}/review`, {token: alice, body: {approvalStatus: "APPROVED"}});
    await status(403, "PUT", `/materials/${s.mathPending._id}/review`, {token: mod, body: {approvalStatus: "APPROVED"}});
    await status(200, "PUT", `/materials/${material._id}/review`, {token: mod, body: {approvalStatus: "APPROVED"}});
    assert.ok((await status(200, "GET", `/materials/${material._id}/access`, {token: alice})).url);
    await status(403, "GET", `/materials/${material._id}/access`, {token: bob});

    assert.equal((await status(200, "GET", `/materials/course/${s.csCourse._id}/pending`, {token: mod})).length, 1);
    await status(403, "GET", `/materials/course/${s.csCourse._id}/pending`, {token: alice});
    assert.equal((await status(200, "GET", `/courses/${s.csCourse._id}/materials`, {token: staff})).length, 4);
    await status(403, "DELETE", `/materials/${s.mathApproved._id}`, {token: mod});
    await status(200, "DELETE", `/materials/${material._id}`, {token: staff});
    assert.deepEqual(storage.removed, [material.storagePath]);
});

test("announcements", async () => {
    const {alice, mod, bob, staff} = s.tokens;
    const body = {title: "T", content: "C", courseId: s.csCourse._id};
    await status(403, "POST", "/announcementCourses", {token: alice, body});
    await status(403, "POST", "/announcementCourses", {token: mod, body: {...body, courseId: s.mathCourse._id}});
    const signature = await status(200, "GET", "/announcementCourses/image-upload-signature?filename=a.png&mimeType=image/png&fileSize=10", {token: mod});
    const {announcement} = await status(201, "POST", "/announcementCourses", {token: mod, body: {...body, imagePath: signature.imagePath}});
    await status(201, "POST", "/announcementCourses", {token: staff, body});
    const url = `/announcementCourses/${announcement._id}`;
    const list = await status(200, "GET", `/announcementCourses/course/${s.csCourse._id}`, {token: alice});
    assert.equal(list.length, 3);
    assert.ok(list.some((item) => item.imageUrl));
    await status(403, "GET", `/announcementCourses/course/${s.csCourse._id}`, {token: bob});
    assert.ok((await status(200, "GET", url, {token: alice})).imageUrl);
    await status(403, "GET", url, {token: bob});
    assert.equal((await status(200, "PUT", url, {token: mod, body: {title: "New"}})).announcement.title, "New");
    await status(200, "DELETE", url, {token: mod});
    assert.deepEqual(storage.removed, [signature.imagePath]);
});
