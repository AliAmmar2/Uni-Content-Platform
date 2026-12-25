const bcrypt = require("bcrypt");
const Admin = require("../models/Admin");
const HttpError = require("../utils/http-error");
const {requireText, requirePassword, onlyDefined, found} = require("../utils/checks");

// Routes already limit everything here to super admins, except getMe and updateAdmin.

exports.createAdmin = async (req, res) => {
    const {username, email, fullName, password, role} = req.body ?? {};
    requireText([username, email, fullName], "Missing required fields");
    requirePassword(password);

    if (await Admin.exists({$or: [{email}, {username}]})) throw new HttpError(400, "Admin already exists");

    const admin = await Admin.create({
        username, email, fullName, role, passwordHash: await bcrypt.hash(password, 12)
    });

    res.status(201).json({message: "Admin created successfully", admin: {...admin.toJSON(), id: admin._id}});
};

exports.getAllAdmins = async (req, res) => {
    res.json(await Admin.find());
};

exports.getMe = async (req, res) => {
    res.json(req.user.data);
};

exports.getAdminById = async (req, res) => {
    res.json(found(await Admin.findById(req.params.id), "Admin"));
};

exports.updateAdmin = async (req, res) => {
    const {username, email, fullName, role} = req.body ?? {};
    const isSelf = req.user.id === req.params.id;
    const isSuperAdmin = req.user.role === "super_admin";

    if (!isSelf && !isSuperAdmin) throw new HttpError(403, "You are not allowed to update this admin");
    if (role !== undefined && !isSuperAdmin) throw new HttpError(403, "Only super admin can change roles");
    // Guarantees there is always at least one super admin left.
    if (role !== undefined && isSelf && role !== req.user.role) {
        throw new HttpError(403, "You cannot change your own role");
    }

    const admin = found(await Admin.findByIdAndUpdate(
        req.params.id,
        onlyDefined({username, email, fullName, role}),
        {new: true, runValidators: true}
    ), "Admin");

    res.json({message: "Admin updated successfully", admin});
};

exports.deleteAdmin = async (req, res) => {
    if (req.user.id === req.params.id) throw new HttpError(403, "You cannot delete yourself");
    found(await Admin.findByIdAndDelete(req.params.id), "Admin");
    res.json({message: "Admin deleted successfully"});
};
