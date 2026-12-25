// Boots the real Express app with the database, storage and email replaced.
const path = require("path");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

Object.assign(process.env, {
    JWT_ACCESS_SECRET: "test-access",
    JWT_REFRESH_SECRET: "test-refresh",
    JWT_EMAIL_SECRET: "test-email",
    JWT_RESET_SECRET: "test-reset",
    SUPABASE_BUCKET: "test-bucket",
    FRONTEND_URL: "http://frontend.test"
});

const src = path.join(__dirname, "../../src");
const mock = (file, exports) => {
    const id = require.resolve(path.join(src, file));
    require.cache[id] = {id, filename: id, loaded: true, exports};
};

const storage = {removed: [], signed: []};
const emails = [];

mock("config/db.config.js", async () => {});
mock("config/supabase.config.js", {
    storage: {
        from: () => ({
            createSignedUploadUrl: async (file) => ({data: {signedUrl: `http://storage.test/${file}`, token: "t"}}),
            createSignedUrl: async (file) => {
                storage.signed.push(file);
                return {data: {signedUrl: `http://storage.test/${file}`}};
            },
            remove: async (files) => { storage.removed.push(...files); return {}; }
        })
    }
});
mock("utils/email.js", {
    sendVerificationEmail: async (to, link) => emails.push({to, link}),
    sendPasswordResetEmail: async (to, link) => emails.push({to, link})
});

const db = require("./fake-db");
const names = ["Admin", "Student", "OfficialStudent", "Faculty", "Major", "Course", "Material", "CourseAnnouncement"];
const models = Object.fromEntries(names.map((name) => [name, require(path.join(src, "models", name))]));
Object.values(models).forEach(db.install);

const app = require(path.join(src, "app"));

let server;
let base;
let clientIp = 0;

const start = () => new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
        base = `http://127.0.0.1:${server.address().port}`;
        resolve(base);
    });
});
const stop = () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); });

// Each request uses its own client address, so rate limits only apply when a test asks for one.
async function request(method, url, {token, body, ip} = {}) {
    clientIp += 1;
    const response = await fetch(base + url, {
        method,
        headers: {
            "Content-Type": "application/json",
            "X-Forwarded-For": ip || `10.1.${clientIp >> 8}.${clientIp & 255}`,
            ...(token && {Authorization: `Bearer ${token}`})
        },
        body: body && JSON.stringify(body)
    });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return {status: response.status, body: json, text};
}

const PASSWORD = "correct-password";
const passwordHash = bcrypt.hashSync(PASSWORD, 4);

const tokenFor = (doc, userType) =>
    jwt.sign({id: String(doc._id), role: doc.role, userType}, process.env.JWT_ACCESS_SECRET, {expiresIn: "1h"});

async function seed() {
    db.reset();
    storage.removed.length = storage.signed.length = emails.length = 0;
    const {Admin, Student, Faculty, Major, Course, Material, CourseAnnouncement} = models;

    const faculty = await Faculty.create({name: "Science", code: "SCI"});
    const cs = await Major.create({name: "CS", code: "CS", faculty: faculty._id});
    const math = await Major.create({name: "Math", code: "MA", faculty: faculty._id});

    const course = (name, major, academicYear) => Course.create({
        name, code: name, credits: 3, major: major._id, academicYear, calendarYear: 2026, semester: "SEM1"
    });
    const csCourse = await course("CS1", cs, 1);
    const csYear2 = await course("CS2", cs, 2);
    const mathCourse = await course("MA1", math, 1);

    const student = (name, major, extra) => Student.create({
        universityId: name, universityEmail: `${name}@example.test`, name, faculty: faculty._id, major: major._id,
        academicYear: 1, calendarYear: 2026, status: "ACTIVE", emailVerified: true, passwordHash, ...extra
    });
    const alice = await student("alice", cs);
    const mod = await student("mod", cs, {role: "MODERATOR"});
    const bob = await student("bob", math);

    const admin = (username, role) => Admin.create({
        username, email: `${username}@example.test`, fullName: username, role, passwordHash
    });
    const root = await admin("root", "super_admin");
    const staff = await admin("staff", "admin");

    const material = (title, courseDoc, uploader, approvalStatus) => Material.create({
        title, course: courseDoc._id, storagePath: `uploads/${crypto.randomUUID()}.pdf`, mimeType: "application/pdf",
        uploadedBy: uploader._id, uploadedByModel: "Student", uploadedByName: uploader.name, approvalStatus
    });
    const csApproved = await material("cs-approved", csCourse, alice, "APPROVED");
    const csPending = await material("cs-pending", csCourse, alice, "PENDING");
    const mathApproved = await material("math-approved", mathCourse, bob, "APPROVED");
    const mathPending = await material("math-pending", mathCourse, bob, "PENDING");

    const announcement = await CourseAnnouncement.create({
        title: "Hello", content: "World", course: csCourse._id, postedBy: mod._id, postedByModel: "Student",
        postedByName: "mod", imagePath: `announcement-images/${crypto.randomUUID()}.png`
    });

    return {
        faculty, cs, math, csCourse, csYear2, mathCourse, alice, mod, bob, root, staff,
        csApproved, csPending, mathApproved, mathPending, announcement,
        tokens: {
            alice: tokenFor(alice, "STUDENT"), mod: tokenFor(mod, "STUDENT"), bob: tokenFor(bob, "STUDENT"),
            root: tokenFor(root, "ADMIN"), staff: tokenFor(staff, "ADMIN")
        }
    };
}

module.exports = {start, stop, request, seed, models, storage, emails, PASSWORD};
