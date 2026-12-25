const router = require("express").Router();
const controller = require("../controllers/faculty.controller");
const {anyUser, adminOnly} = require("../middleware/auth");

router.get("/", anyUser, controller.getAllFaculties);
router.post("/", adminOnly, controller.createFaculty);
router.get("/:id", adminOnly, controller.getFacultyById);
router.put("/:id", adminOnly, controller.updateFaculty);
router.delete("/:id", adminOnly, controller.deleteFaculty);

module.exports = router;
