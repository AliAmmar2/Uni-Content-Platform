const Faculty = require("../models/Faculty");
const Major = require("../models/Major");
const Student = require("../models/Student");
const HttpError = require("../utils/http-error");
const {requireAll, requireUnique, found} = require("../utils/checks");

const readFaculty = async (body = {}, options) => {
    const {name, code, description} = body;
    requireAll([name, code], "Name and code are required");
    await requireUnique(Faculty, {name}, "Faculty name already exists", options);
    await requireUnique(Faculty, {code}, "Faculty code already exists", options);
    return {name, code, description: description || ""};
};

exports.createFaculty = async (req, res) => {
    res.status(201).json(await Faculty.create(await readFaculty(req.body)));
};

exports.getFacultyById = async (req, res) => {
    res.json(found(await Faculty.findById(req.params.id), "Faculty"));
};

exports.getAllFaculties = async (req, res) => {
    res.json(await Faculty.find());
};

exports.updateFaculty = async (req, res) => {
    const {id} = req.params;
    const data = await readFaculty(req.body, {exceptId: id, status: 400});
    res.json(found(await Faculty.findByIdAndUpdate(id, data, {new: true, runValidators: true}), "Faculty"));
};

exports.deleteFaculty = async (req, res) => {
    const faculty = found(await Faculty.findById(req.params.id), "Faculty");
    const [majorCount, studentCount] = await Promise.all([
        Major.countDocuments({faculty: faculty._id}),
        Student.countDocuments({faculty: faculty._id})
    ]);
    if (majorCount || studentCount) {
        throw new HttpError(409, "Cannot delete faculty because it has assigned majors or students",
            {majorCount, studentCount});
    }

    await faculty.deleteOne();
    res.json({message: "Faculty deleted"});
};
