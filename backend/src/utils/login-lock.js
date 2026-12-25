const HttpError = require("./http-error");

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

exports.requireUnlocked = (account) => {
    if (account.lockUntil > Date.now()) {
        throw new HttpError(423, "Account locked. Please try again later.");
    }
};

exports.recordFailure = async (account) => {
    account.loginAttempts = (account.loginAttempts || 0) + 1;
    if (account.loginAttempts >= MAX_ATTEMPTS) {
        account.loginAttempts = 0;
        account.lockUntil = new Date(Date.now() + LOCK_MS);
    }
    await account.save();
};

exports.clear = (account) => {
    account.loginAttempts = 0;
    account.lockUntil = undefined;
};
