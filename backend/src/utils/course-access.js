const Course = require("../models/Course");
const HttpError = require("./http-error");
const {found} = require("./checks");

const idOf = (ref) => String(ref?._id ?? ref);

const isAdmin = (user) => user.userType === "ADMIN";

const sameMajor = (major, user) => isAdmin(user) || idOf(major) === idOf(user.data.major);

// Admins reach every course; students only those of their own major and year.
const inCourse = (course, user) =>
    isAdmin(user) || (
        sameMajor(course.major, user) &&
        course.academicYear === user.data.academicYear &&
        course.calendarYear === user.data.calendarYear
    );

exports.requireMajor = (major, user) => {
    if (!sameMajor(major, user)) throw new HttpError(403, "Access denied: not your major");
};

exports.requireCourse = (course, user) => {
    if (!inCourse(found(course, "Course"), user)) throw new HttpError(403, "Not allowed for this course");
    return course;
};

exports.findCourseFor = async (courseId, user) =>
    exports.requireCourse(await Course.findById(courseId), user);
