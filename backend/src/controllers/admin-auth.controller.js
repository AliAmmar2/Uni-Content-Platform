const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const HttpError = require("../utils/http-error");
const loginLock = require("../utils/login-lock");
const {requireText, requirePassword} = require("../utils/checks");

exports.loginAdmin = async (req, res) => {
    const {username, password} = req.body ?? {};
    requireText([username, password], "Invalid credentials");

    const admin = await Admin.findOne({username});
    if (!admin) throw new HttpError(400, "Invalid credentials");
    loginLock.requireUnlocked(admin);

    if (!await bcrypt.compare(password, admin.passwordHash)) {
        await loginLock.recordFailure(admin);
        throw new HttpError(400, "Invalid credentials");
    }

    loginLock.clear(admin);
    admin.lastLogin = new Date();
    await admin.save();

    const token = jwt.sign(
        {id: admin._id, role: admin.role, userType: "ADMIN"},
        process.env.JWT_ACCESS_SECRET,
        {expiresIn: "7d"}
    );

    res.json({
        token,
        admin: {id: admin._id, username: admin.username, role: admin.role, lastLogin: admin.lastLogin}
    });
};

exports.updatePassword = async (req, res) => {
    const {oldPassword, newPassword} = req.body ?? {};
    requireText([oldPassword, newPassword], "Old password and new password are required");
    requirePassword(newPassword, "New password must be at least 8 characters");

    const admin = await Admin.findById(req.user.id);
    if (!await bcrypt.compare(oldPassword, admin.passwordHash)) {
        throw new HttpError(400, "Old password is incorrect");
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    admin.lastPasswordUpdate = new Date();
    await admin.save();

    res.json({message: "Password updated successfully", lastPasswordUpdate: admin.lastPasswordUpdate});
};
