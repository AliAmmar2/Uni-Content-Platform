const {v4: uuidv4} = require("uuid");
const supabase = require("../config/supabase.config");
const HttpError = require("./http-error");

const BUCKET = process.env.SUPABASE_BUCKET || "course-material";
const MAX_FILE_SIZE = 50 * 1024 * 1024; // Supabase free plan limit
const LINK_SECONDS = 60 * 60;

const bucket = () => supabase.storage.from(BUCKET);

exports.createUpload = async (folder, {filename, mimeType, fileSize}, isAllowedType) => {
    if (!filename || !mimeType || !fileSize) {
        throw new HttpError(400, "filename, mimeType and fileSize are required");
    }
    if (!(Number(fileSize) > 0)) throw new HttpError(400, "Invalid file size");
    if (Number(fileSize) > MAX_FILE_SIZE) throw new HttpError(400, "Maximum file size is 50MB");
    if (typeof mimeType !== "string" || !isAllowedType(mimeType)) throw new HttpError(400, "Unsupported file type");

    const extension = String(filename).toLowerCase().match(/\.[a-z0-9]{1,10}$/)?.[0] ?? "";
    const storagePath = `${folder}/${uuidv4()}${extension}`;
    const {data, error} = await bucket().createSignedUploadUrl(storagePath);

    if (error) throw error;
    return {signedUrl: data.signedUrl, token: data.token, storagePath};
};

// Clients send back the path they uploaded to. Accept only paths this server could have
// issued, and only once, so a record can never point at (or delete) another record's file.
exports.requireNewPath = async (folder, storagePath, Model, field) => {
    const issued = new RegExp(`^${folder}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(\\.[a-z0-9]{1,10})?$`);
    if (typeof storagePath !== "string" || !issued.test(storagePath) || await Model.exists({[field]: storagePath})) {
        throw new HttpError(400, "Invalid storage path");
    }
};

exports.getLink = async (storagePath, options = {}) => {
    const {data, error} = await bucket().createSignedUrl(storagePath, LINK_SECONDS, options);
    if (error) throw error;
    return data.signedUrl;
};

exports.removeFile = (storagePath) => bucket().remove([storagePath]);
