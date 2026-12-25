const Material = require("../models/Material");
const HttpError = require("../utils/http-error");
const storage = require("../utils/storage");
const {findCourseFor, requireCourse} = require("../utils/course-access");
const {requireAll, found} = require("../utils/checks");

const FOLDER = "uploads";
const ALLOWED_TYPES = new Set([
    "application/pdf",
    // Word, Excel, PowerPoint
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/html",
    // Images
    "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/bmp",
    // Video
    "video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/x-msvideo",
    // Audio
    "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4", "audio/x-m4a"
]);

const findMaterialFor = async (req) => {
    const material = found(await Material.findById(req.params.id).populate("course"), "Material");
    requireCourse(material.course, req.user);
    return material;
};

const listByStatus = (approvalStatus) => async (req, res) => {
    const course = await findCourseFor(req.params.courseId, req.user);
    res.json(await Material.find({course: course._id, approvalStatus})
        .populate("uploadedBy", "name fullName role")
        .populate("course", "name code academicYear calendarYear semester")
        .sort({createdAt: -1}));
};

exports.getApprovedMaterialsByCourse = listByStatus("APPROVED");
exports.getPendingMaterialsByCourseId = listByStatus("PENDING");

exports.getUploadSignature = async (req, res) => {
    const {signedUrl, storagePath} = await storage.createUpload(FOLDER, req.query, (type) => ALLOWED_TYPES.has(type));
    res.json({signedUrl, storagePath});
};

exports.uploadMaterial = async (req, res) => {
    const {title, description, courseId, storagePath, originalFilename, mimeType} = req.body ?? {};
    requireAll([title, courseId, storagePath]);
    const course = await findCourseFor(courseId, req.user);
    await storage.requireNewPath(FOLDER, storagePath, Material, "storagePath");

    const isAdmin = req.user.userType === "ADMIN";
    const material = await Material.create({
        title, description, storagePath, originalFilename, mimeType,
        uploadedBy: req.user.id,
        uploadedByModel: isAdmin ? "Admin" : "Student",
        uploadedByName: isAdmin ? req.user.data.fullName : req.user.data.name,
        course: course._id,
        approvalStatus: req.user.role === "STUDENT" ? "PENDING" : "APPROVED"
    });

    res.status(201).json({message: "Material uploaded", material});
};

exports.getMaterialAccessUrl = async (req, res) => {
    const material = await findMaterialFor(req);
    if (req.user.role === "STUDENT" && material.approvalStatus !== "APPROVED") {
        throw new HttpError(403, "Not approved yet");
    }

    const options = req.query.mode === "download" ? {download: material.originalFilename || true} : {};
    res.json({url: await storage.getLink(material.storagePath, options)});
};

exports.reviewMaterial = async (req, res) => {
    const {approvalStatus, rejectionReason} = req.body ?? {};
    if (!["APPROVED", "REJECTED"].includes(approvalStatus)) throw new HttpError(400, "Invalid status");

    const material = await findMaterialFor(req);
    material.approvalStatus = approvalStatus;
    material.rejectionReason = approvalStatus === "REJECTED"
        ? rejectionReason || "No reason provided"
        : undefined;
    await material.save();

    res.json({message: "Updated", material});
};

exports.deleteMaterial = async (req, res) => {
    const material = await findMaterialFor(req);
    await storage.removeFile(material.storagePath);
    await material.deleteOne();
    res.json({message: "Material deleted successfully"});
};
