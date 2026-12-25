const Course = require("../models/Course");
const Material = require("../models/Material");
const Major = require("../models/Major");
const Student = require("../models/Student");
const HttpError = require("../utils/http-error");
const {requireMajor, findCourseFor} = require("../utils/course-access");
const {requireAll, requireUnique, found} = require("../utils/checks");

const withMajor = (query) => query.populate("major", "name code");

const readCourse = async (body = {}, options) => {
    const {name, code, description, credits, major, academicYear, calendarYear, semester} = body;
    requireAll([name, code, major, academicYear, calendarYear, credits, semester]);
    found(await Major.findById(major), "Major");
    await requireUnique(Course, {code}, "Course code already exists", options);
    await requireUnique(Course, {major, name}, "Course name already exists in this major", options);
    return {name, code, description: description || "", credits, major, academicYear, calendarYear, semester};
};

exports.createCourse = async (req, res) => {
    const course = await Course.create(await readCourse(req.body));
    res.status(201).json({
        message: "Course created successfully",
        course: await withMajor(Course.findById(course._id))
    });
};

exports.updateCourse = async (req, res) => {
    const course = found(await Course.findById(req.params.id), "Course");
    course.set(await readCourse(req.body, {exceptId: req.params.id}));
    await course.save();
    res.json({
        message: "Course updated successfully",
        course: await withMajor(Course.findById(course._id))
    });
};

exports.getAllCourses = async (req, res) => {
    res.json(await withMajor(Course.find()).sort({createdAt: -1}));
};

exports.getAllCoursesFiltered = async (req, res) => {
    const {major, calendarYear, academicYear} = req.query;
    const filter = {
        ...(major && {major}),
        ...(calendarYear && {calendarYear: Number(calendarYear)}),
        ...(academicYear && {academicYear: Number(academicYear)})
    };
    res.json(await withMajor(Course.find(filter)).sort({academicYear: 1, semester: 1, name: 1}));
};

exports.getCoursesByMajor = async (req, res) => {
    const {majorId} = req.params;
    requireMajor(majorId, req.user);
    res.json(await withMajor(Course.find({major: majorId})).sort({academicYear: 1, semester: 1}));
};

exports.getMyMajorCourses = async (req, res) => {
    const {major, academicYear, calendarYear} = req.user.data;
    res.json(await withMajor(Course.find({major, academicYear, calendarYear})).sort({semester: 1, code: 1}));
};

exports.getCourseById = async (req, res) => {
    const course = found(await withMajor(Course.findById(req.params.id)), "Course");
    requireMajor(course.major, req.user);
    res.json(course);
};

// Admins and moderators see every status; students only approved materials.
exports.getCourseMaterials = async (req, res) => {
    const course = await findCourseFor(req.params.id, req.user);
    const filter = {course: course._id};
    if (req.user.role === "STUDENT") filter.approvalStatus = "APPROVED";

    res.json(await Material.find(filter).populate("uploadedBy", "name fullName").sort({createdAt: -1}));
};

exports.deleteCourse = async (req, res) => {
    const course = found(await Course.findById(req.params.id), "Course");
    if (await Material.exists({course: course._id})) {
        throw new HttpError(400, "Cannot delete course. It has associated materials.");
    }

    const {major, academicYear, calendarYear} = course;
    if (await Student.exists({major, academicYear, calendarYear})) {
        throw new HttpError(400, "Cannot delete course. It is currently assigned to students.");
    }

    await course.deleteOne();
    res.json({message: "Course deleted successfully"});
};
