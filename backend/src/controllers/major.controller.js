const Major = require("../models/Major");
const Student = require("../models/Student");
const Course = require("../models/Course");
const HttpError = require("../utils/http-error");
const {requireMajor} = require("../utils/course-access");
const {requireAll, requireUnique, found} = require("../utils/checks");

const readMajor = async (body = {}, options) => {
    const {name, code, faculty, description, totalCredits, duration} = body;
    requireAll([name, code, faculty], "Name, code, and faculty are required");
    await requireUnique(Major, {name}, "Major name already exists", options);
    await requireUnique(Major, {code}, "Major code already exists", options);
    return {name, code, faculty, description: description || "", totalCredits, duration};
};

exports.getMajorById = async (req, res) => {
    const major = found(await Major.findById(req.params.id).populate("faculty", "name code"), "Major");
    requireMajor(major, req.user);

    const courses = await Course.find({major: major._id}).sort({academicYear: 1, semester: 1, name: 1});
    res.json({...major.toObject(), courses});
};

exports.getAllMajors = async (req, res) => {
    const [majors, counts] = await Promise.all([
        Major.find().populate("faculty", "name code").sort({name: 1}),
        Course.aggregate([{$group: {_id: "$major", count: {$sum: 1}}}])
    ]);
    const countByMajor = new Map(counts.map(({_id, count}) => [String(_id), count]));

    res.json(majors.map((major) => ({
        ...major.toObject(),
        courseCount: countByMajor.get(String(major._id)) ?? 0
    })));
};

exports.getMajorsByFaculty = async (req, res) => {
    res.json(await Major.find({faculty: req.params.facultyId}).populate("faculty").sort({name: 1}));
};

exports.createMajor = async (req, res) => {
    const major = await Major.create(await readMajor(req.body));
    res.status(201).json(await Major.findById(major._id).populate("faculty", "name code"));
};

exports.updateMajor = async (req, res) => {
    const {id} = req.params;
    const data = await readMajor(req.body, {exceptId: id});
    res.json(found(await Major.findByIdAndUpdate(id, data, {new: true, runValidators: true})
        .populate("faculty", "name code"), "Major"));
};

exports.deleteMajor = async (req, res) => {
    const major = found(await Major.findById(req.params.id), "Major");
    if (await Student.exists({major: major._id})) {
        throw new HttpError(400, "Cannot delete major with assigned students");
    }
    if (await Course.exists({major: major._id})) {
        throw new HttpError(400, "Cannot delete major with assigned courses");
    }

    await major.deleteOne();
    res.json({message: "Major deleted successfully"});
};
