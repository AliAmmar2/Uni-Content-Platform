const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const Admin = require("../models/Admin");
const HttpError = require("../utils/http-error");

// Loads the account on every request, so a role change, suspension or deletion
// takes effect at once instead of when the token expires.
const authenticate = async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (scheme !== "Bearer" || !token) throw new HttpError(401, "Authentication required");

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (error) {
        throw new HttpError(401, error.name === "TokenExpiredError"
            ? "Token expired. Please login again."
            : "Invalid token");
    }

    const Account = decoded.userType === "ADMIN" ? Admin : Student;
    const account = await Account.findById(decoded.id).select("-passwordHash");

    if (!account) throw new HttpError(401, "User not found");
    if (Account === Student && account.status !== "ACTIVE") throw new HttpError(403, "Account inactive");

    req.user = {
        id: String(account._id),
        userType: Account === Admin ? "ADMIN" : "STUDENT",
        role: account.role,
        data: account
    };
    next();
};

const allow = (...roles) => [authenticate, (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, "Forbidden: insufficient permissions");
    next();
}];

// The only place that decides which roles can use a route.
module.exports = {
    anyUser: authenticate,
    studentOnly: allow("STUDENT", "MODERATOR"),
    staffOnly: allow("MODERATOR", "admin", "super_admin"),
    adminOnly: allow("admin", "super_admin"),
    superAdminOnly: allow("super_admin")
};
