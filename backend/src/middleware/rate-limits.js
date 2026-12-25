const rateLimit = require("express-rate-limit");

const MINUTE = 60 * 1000;

const limit = (max, minutes, action) => rateLimit({
    windowMs: minutes * MINUTE,
    max,
    message: {message: `Too many ${action} attempts. Please try again later.`}
});

module.exports = {
    studentLogin: limit(10, 15, "login"),
    adminLogin: limit(10, 15, "login"),
    register: limit(5, 60, "registration"),
    forgotPassword: limit(10, 15, "password reset"),
    resetPassword: limit(10, 15, "password reset"),
    emailLookup: limit(10, 15, "lookup")
};
