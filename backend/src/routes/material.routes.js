const router = require("express").Router();
const controller = require("../controllers/material.controller");
const {anyUser, staffOnly} = require("../middleware/auth");

router.post("/", anyUser, controller.uploadMaterial);
router.get("/upload-signature", anyUser, controller.getUploadSignature);
router.get("/course/:courseId", anyUser, controller.getApprovedMaterialsByCourse);
router.get("/course/:courseId/pending", staffOnly, controller.getPendingMaterialsByCourseId);
router.get("/:id/access", anyUser, controller.getMaterialAccessUrl);
router.put("/:id/review", staffOnly, controller.reviewMaterial);
router.delete("/:id", staffOnly, controller.deleteMaterial);

module.exports = router;
