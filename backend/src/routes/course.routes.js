const router = require("express").Router();
const controller = require("../controllers/course.controller");
const {anyUser, studentOnly, adminOnly} = require("../middleware/auth");

router.get("/", adminOnly, controller.getAllCoursesFiltered);
router.post("/", adminOnly, controller.createCourse);
router.get("/all", adminOnly, controller.getAllCourses);
router.get("/my-major", studentOnly, controller.getMyMajorCourses);
router.get("/by-major/:majorId", anyUser, controller.getCoursesByMajor);
router.get("/:id", anyUser, controller.getCourseById);
router.get("/:id/materials", anyUser, controller.getCourseMaterials);
router.put("/:id", adminOnly, controller.updateCourse);
router.delete("/:id", adminOnly, controller.deleteCourse);

module.exports = router;
