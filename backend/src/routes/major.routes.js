const router = require("express").Router();
const controller = require("../controllers/major.controller");
const {anyUser, adminOnly} = require("../middleware/auth");

router.get("/", adminOnly, controller.getAllMajors);
router.post("/", adminOnly, controller.createMajor);
router.get("/faculty/:facultyId", adminOnly, controller.getMajorsByFaculty);
router.get("/:id", anyUser, controller.getMajorById);
router.put("/:id", adminOnly, controller.updateMajor);
router.delete("/:id", adminOnly, controller.deleteMajor);

module.exports = router;
