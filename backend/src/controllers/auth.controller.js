const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const OfficialStudent = require("../models/OfficialStudent");
const HttpError = require("../utils/http-error");
const loginLock = require("../utils/login-lock");
const tokens = require("../utils/jwt");
const {sendVerificationEmail, sendPasswordResetEmail} = require("../utils/email");
const {validateUniversityEmail, validateUniversityId} = require("../utils/validation");
const {requireText, requirePassword, found} = require("../utils/checks");

const verifyLink = (token, secret, expired, invalid) => {
    try {
        return jwt.verify(token, secret);
    } catch (error) {
        throw error.name === "TokenExpiredError" ? expired : invalid;
    }
};

exports.register = async (req, res) => {
    const {universityEmail, universityId, password, confirmPassword} = req.body ?? {};
    requireText([universityEmail, universityId, password, confirmPassword], "Missing required fields");

    const email = universityEmail.toLowerCase().trim();
    const id = universityId.trim();

    if (!validateUniversityEmail(email)) throw new HttpError(400, "Invalid university email");
    if (!validateUniversityId(id)) throw new HttpError(400, "Invalid university ID");
    if (password !== confirmPassword) throw new HttpError(400, "Passwords do not match");
    requirePassword(password);

    const existing = await Student.findOne({$or: [{universityEmail: email}, {universityId: id}]});
    if (existing?.emailVerified) throw new HttpError(409, "Account already exists");
    if (existing) {
        return res.json({message: "Account exists but not verified. Please check your email."});
    }

    const official = await OfficialStudent.findOne({universityEmail: email, universityId: id});
    if (!official) throw new HttpError(403, "Registration not allowed");

    const {name, faculty, major, academicYear, calendarYear} = official;
    const student = await Student.create({
        universityId: official.universityId,
        universityEmail: official.universityEmail,
        name, faculty, major, academicYear, calendarYear,
        passwordHash: await bcrypt.hash(password, 12)
    });

    await sendVerificationEmail(student.universityEmail, tokens.emailVerificationLink(student));
    res.status(201).json({message: "Registration successful. Please verify your email."});
};

exports.verifyEmail = async (req, res) => {
    const {token} = req.body ?? {};
    requireText([token], "Token is required");

    const decoded = verifyLink(token, process.env.JWT_EMAIL_SECRET,
        new HttpError(401, "Verification link expired"),
        new HttpError(400, "Invalid verification token"));
    if (decoded.type !== "email-verification") throw new HttpError(403, "Invalid token type");

    const student = found(await Student.findById(decoded.id), "User");
    student.emailVerified = true;
    // Must not reactivate a student who was suspended in the meantime.
    if (student.status === "PENDING_VERIFICATION") student.status = "ACTIVE";
    await student.save();

    res.json({message: "Email verified successfully"});
};

exports.login = async (req, res) => {
    const {universityEmail, universityId, password} = req.body ?? {};
    requireText([universityEmail, universityId, password], "Missing credentials");

    const student = await Student.findOne({universityEmail: universityEmail.toLowerCase().trim()})
        .populate("faculty", "name")
        .populate("major", "name");

    if (!student) throw new HttpError(404, "Email not registered. Please sign up.");
    if (student.universityId !== universityId.trim()) throw new HttpError(401, "University ID is wrong");
    loginLock.requireUnlocked(student);

    if (!await bcrypt.compare(password, student.passwordHash)) {
        await loginLock.recordFailure(student);
        throw new HttpError(401, "Wrong credentials");
    }
    if (!student.emailVerified) throw new HttpError(403, "Please verify your email");
    if (student.status !== "ACTIVE") throw new HttpError(403, "Account inactive");

    loginLock.clear(student);
    await student.save();

    res.json({
        accessToken: tokens.generateAccessToken(student),
        refreshToken: tokens.generateRefreshToken(student),
        user: student
    });
};

exports.forgotPassword = async (req, res) => {
    const {universityEmail} = req.body ?? {};
    requireText([universityEmail], "University email is required");

    const student = await Student.findOne({universityEmail: universityEmail.toLowerCase().trim()});
    if (student) await sendPasswordResetEmail(student.universityEmail, tokens.passwordResetLink(student));

    res.json({message: "If the account exists, a password reset email has been sent"});
};

exports.resetPassword = async (req, res) => {
    const {token, password} = req.body ?? {};
    requireText([token, password], "Token and password are required");
    requirePassword(password);

    const decoded = verifyLink(token, process.env.JWT_RESET_SECRET,
        new HttpError(400, "Reset link has expired"),
        new HttpError(400, "Invalid reset token"));
    if (decoded.type !== "password-reset") throw new HttpError(400, "Invalid token");

    const student = found(await Student.findById(decoded.id), "User");
    if (decoded.password !== tokens.passwordFingerprint(student)) {
        throw new HttpError(400, "Reset link has already been used");
    }

    student.passwordHash = await bcrypt.hash(password, 12);
    await student.save();

    res.json({message: "Password reset successfully"});
};
