const router = require("express").Router();
const controller = require("../controllers/courseAnnouncement.controller");
const {anyUser, staffOnly} = require("../middleware/auth");

router.post("/", staffOnly, controller.createAnnouncement);
router.get("/image-upload-signature", staffOnly, controller.getImageUploadSignature);
router.get("/course/:courseId", anyUser, controller.getCourseAnnouncements);
router.get("/:id", anyUser, controller.getAnnouncementById);
router.put("/:id", staffOnly, controller.updateAnnouncement);
router.delete("/:id", staffOnly, controller.deleteAnnouncement);

module.exports = router;
