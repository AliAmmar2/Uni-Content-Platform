const HttpError = require("./http-error");

const MIN_PASSWORD_LENGTH = 8;

// Requiring real strings also stops query objects such as {"$ne": null} reaching the database.
exports.requireText = (values, message) => {
    if (values.some((value) => typeof value !== "string" || !value.trim())) {
        throw new HttpError(400, message);
    }
};

exports.requireAll = (values, message = "Missing required fields") => {
    if (values.some((value) => !value)) throw new HttpError(400, message);
};

exports.requirePassword = (password, message = "Password must be at least 8 characters") => {
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, message);
    }
};

// Leaves fields the client did not send out of an update.
exports.onlyDefined = (values) =>
    Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));

exports.found = (doc, name) => {
    if (!doc) throw new HttpError(404, `${name} not found`);
    return doc;
};

exports.requireUnique = async (Model, filter, message, {exceptId, status = 409} = {}) => {
    const others = exceptId ? {...filter, _id: {$ne: exceptId}} : filter;
    if (await Model.exists(others)) throw new HttpError(status, message);
};
