const Announcement = require("../models/CourseAnnouncement");
const storage = require("../utils/storage");
const {findCourseFor, requireCourse} = require("../utils/course-access");
const {requireText, requireAll, found} = require("../utils/checks");

const FOLDER = "announcement-images";
// SVG files can carry scripts, so only plain image formats are accepted.
const isImage = (type) => type.startsWith("image/") && type !== "image/svg+xml";

const findAnnouncementFor = async (req) => {
    const announcement = found(await Announcement.findById(req.params.id).populate("course"), "Announcement");
    requireCourse(announcement.course, req.user);
    return announcement;
};

// A missing image should not stop the announcement from loading.
const withImageUrl = async (announcement) => ({
    ...announcement.toObject(),
    imageUrl: announcement.imagePath
        ? await storage.getLink(announcement.imagePath).catch(() => null)
        : null
});

exports.getImageUploadSignature = async (req, res) => {
    const upload = await storage.createUpload(FOLDER, req.query, isImage);
    res.json({...upload, imagePath: upload.storagePath});
};

exports.createAnnouncement = async (req, res) => {
    const {title, content, courseId, imagePath, imageMimeType, imageOriginalFilename} = req.body ?? {};
    requireText([title, content], "Missing required fields");
    requireAll([courseId]);
    const course = await findCourseFor(courseId, req.user);
    if (imagePath) await storage.requireNewPath(FOLDER, imagePath, Announcement, "imagePath");

    const isAdmin = req.user.userType === "ADMIN";
    const announcement = await Announcement.create({
        title, content,
        course: course._id,
        postedBy: req.user.id,
        postedByModel: isAdmin ? "Admin" : "Student",
        postedByName: isAdmin ? req.user.data.fullName : req.user.data.name,
        ...(imagePath && {imagePath, imageMimeType, imageOriginalFilename})
    });

    res.status(201).json({message: "Announcement created successfully", announcement});
};

exports.getCourseAnnouncements = async (req, res) => {
    const course = await findCourseFor(req.params.courseId, req.user);
    const announcements = await Announcement.find({course: course._id})
        .populate("postedBy", "name fullName role")
        .sort({createdAt: -1});
    res.json(await Promise.all(announcements.map(withImageUrl)));
};

exports.getAnnouncementById = async (req, res) => {
    res.json(await withImageUrl(await findAnnouncementFor(req)));
};

exports.updateAnnouncement = async (req, res) => {
    const {title, content, imagePath, imageMimeType, imageOriginalFilename} = req.body ?? {};
    const announcement = await findAnnouncementFor(req);

    if (title?.trim()) announcement.title = title;
    if (content?.trim()) announcement.content = content;
    if (imagePath !== undefined && imagePath !== announcement.imagePath) {
        if (imagePath) await storage.requireNewPath(FOLDER, imagePath, Announcement, "imagePath");
        announcement.set({
            imagePath: imagePath || undefined,
            imageMimeType: imageMimeType || undefined,
            imageOriginalFilename: imageOriginalFilename || undefined
        });
    }
    await announcement.save();

    res.json({message: "Announcement updated successfully", announcement});
};

exports.deleteAnnouncement = async (req, res) => {
    const announcement = await findAnnouncementFor(req);
    if (announcement.imagePath) await storage.removeFile(announcement.imagePath);
    await announcement.deleteOne();
    res.json({message: "Announcement deleted successfully"});
};
