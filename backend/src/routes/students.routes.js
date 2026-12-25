const router = require("express").Router();
const controller = require("../controllers/students.controller");
const {studentOnly, adminOnly, superAdminOnly} = require("../middleware/auth");
const limits = require("../middleware/rate-limits");

router.post("/email-by-university-id", limits.emailLookup, controller.getEmailByUniversityId);
router.get("/me", studentOnly, controller.getMe);
router.put("/me/password", studentOnly, controller.changeOwnPassword);

router.put("/:id/password-by-super-admin", superAdminOnly, controller.updatePasswordBySuperAdmin);
router.get("/", adminOnly, controller.getStudents);
router.post("/", adminOnly, controller.createStudent);
router.get("/:id", adminOnly, controller.getStudentById);
router.put("/:id", adminOnly, controller.updateStudent);
router.delete("/:id", adminOnly, controller.deleteStudent);

module.exports = router;
