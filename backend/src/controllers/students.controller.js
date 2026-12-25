const bcrypt = require("bcrypt");
const Student = require("../models/Student");
const Admin = require("../models/Admin");
const HttpError = require("../utils/http-error");
const loginLock = require("../utils/login-lock");
const {emailVerificationLink} = require("../utils/jwt");
const {sendVerificationEmail} = require("../utils/email");
const {requireText, requireAll, requirePassword, requireUnique, onlyDefined, found} = require("../utils/checks");

const withDetails = (query) => query.populate("faculty").populate("major");

const readProfile = (body = {}) => {
    const {universityId, universityEmail, name, faculty, major, academicYear, calendarYear, role} = body;
    const message = "All required fields must be provided";
    requireText([universityId, universityEmail, name], message);
    requireAll([faculty, major, academicYear, calendarYear], message);
    return {
        universityId: universityId.trim(),
        universityEmail: universityEmail.toLowerCase().trim(),
        name, faculty, major, academicYear, calendarYear, role
    };
};

const setPassword = async (student, password) => {
    student.passwordHash = await bcrypt.hash(password, 12);
    loginLock.clear(student);
    await student.save();
};

exports.getStudents = async (req, res) => {
    res.json(await withDetails(Student.find()));
};

exports.getStudentById = async (req, res) => {
    res.json(found(await withDetails(Student.findById(req.params.id)), "Student"));
};

exports.getMe = async (req, res) => {
    res.json(await Student.findById(req.user.id)
        .populate("faculty", "name code")
        .populate("major", "name code"));
};

exports.createStudent = async (req, res) => {
    const profile = readProfile(req.body);
    const {universityId, universityEmail} = profile;
    requirePassword(req.body.password);
    await requireUnique(Student, {$or: [{universityId}, {universityEmail}]}, "Student already exists");

    // Stays pending until the student verifies their email.
    const student = await Student.create({
        ...profile,
        passwordHash: await bcrypt.hash(req.body.password, 12)
    });
    await sendVerificationEmail(universityEmail, emailVerificationLink(student));

    res.status(201).json({
        message: "Student created successfully. Verification email sent.",
        student: await withDetails(Student.findById(student._id))
    });
};

exports.updateStudent = async (req, res) => {
    const exceptId = req.params.id;
    const profile = readProfile(req.body);
    const {universityId, universityEmail} = profile;
    await requireUnique(Student, {universityId}, "University ID already exists", {exceptId});
    await requireUnique(Student, {universityEmail}, "University email already exists", {exceptId});

    res.json(found(await withDetails(Student.findByIdAndUpdate(
        exceptId,
        onlyDefined({...profile, status: req.body.status}),
        {new: true, runValidators: true}
    )), "Student"));
};

exports.deleteStudent = async (req, res) => {
    found(await Student.findByIdAndDelete(req.params.id), "Student");
    res.json({message: "Student deleted successfully"});
};

exports.updatePasswordBySuperAdmin = async (req, res) => {
    const {superAdminPassword, newPassword} = req.body ?? {};
    requireText([superAdminPassword, newPassword], "Super admin password and new password are required");
    requirePassword(newPassword, "New password must be at least 8 characters");

    const admin = await Admin.findById(req.user.id);
    if (!await bcrypt.compare(superAdminPassword, admin.passwordHash)) {
        throw new HttpError(400, "Super admin password is incorrect");
    }

    await setPassword(found(await Student.findById(req.params.id), "Student"), newPassword);
    res.json({message: "Student password updated successfully"});
};

exports.changeOwnPassword = async (req, res) => {
    const {oldPassword, newPassword} = req.body ?? {};
    requireText([oldPassword, newPassword], "Old password and new password are required");
    requirePassword(newPassword, "New password must be at least 8 characters");

    const student = await Student.findById(req.user.id);
    if (!await bcrypt.compare(oldPassword, student.passwordHash)) {
        throw new HttpError(400, "Old password is incorrect");
    }
    if (oldPassword === newPassword) {
        throw new HttpError(400, "New password must be different from old password");
    }

    await setPassword(student, newPassword);
    res.json({message: "Password changed successfully"});
};

exports.getEmailByUniversityId = async (req, res) => {
    const {universityId} = req.body ?? {};
    requireText([universityId], "University ID is required");

    const student = found(await Student.findOne({universityId: universityId.trim()}), "Student");
    res.json({email: maskEmail(student.universityEmail)});
};

function maskEmail(email) {
    const [username, domain] = email.split("@");
    const shown = username.length <= 4 ? 1 : 2;
    const stars = "*".repeat(Math.max(username.length - shown * 2, 0));
    return `${username.slice(0, shown)}${stars}${username.slice(-shown)}@${domain}`;
}
