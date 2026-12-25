const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const sign = (student, claims, secret, expiresIn) =>
    jwt.sign({id: String(student._id), ...claims}, secret, {expiresIn});

exports.generateAccessToken = (student) =>
    sign(student, {role: student.role, userType: "STUDENT"}, process.env.JWT_ACCESS_SECRET, "1h");

exports.generateRefreshToken = (student) =>
    sign(student, {type: "refresh", userType: "STUDENT"}, process.env.JWT_REFRESH_SECRET, "7d");

exports.emailVerificationLink = (student) => {
    const token = sign(student, {type: "email-verification"}, process.env.JWT_EMAIL_SECRET, "15m");
    return `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
};

// Changes whenever the password does, which makes each reset link single-use.
exports.passwordFingerprint = (student) =>
    crypto.createHash("sha256").update(student.passwordHash).digest("hex").slice(0, 16);

exports.passwordResetLink = (student) => {
    const claims = {type: "password-reset", password: exports.passwordFingerprint(student)};
    const token = sign(student, claims, process.env.JWT_RESET_SECRET, "30m");
    return `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
};
