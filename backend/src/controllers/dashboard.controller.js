const Student = require("../models/Student");
const Course = require("../models/Course");
const HttpError = require("../utils/http-error");

exports.getDashboard = async (req, res) => {
    const student = await Student.findById(req.user.id)
        .populate("faculty", "name code")
        .populate("major", "name code");
    if (!student.major) throw new HttpError(400, "Student has no major assigned");

    const {name, universityId, academicYear, faculty, major, role} = student;
    const calendarYear = Number.parseInt(req.query.calendarYear, 10) || student.calendarYear;
    const [list, years] = await Promise.all([
        Course.find({major: major._id, academicYear, calendarYear})
            .select("name code credits semester description"),
        Course.distinct("calendarYear", {major: major._id, academicYear})
    ]);

    res.json({
        student: {name, universityId, academicYear, calendarYear: student.calendarYear, faculty, major, role},
        courses: {
            displayedCalendarYear: calendarYear,
            availableCalendarYears: years.sort((a, b) => a - b),
            list
        }
    });
};
