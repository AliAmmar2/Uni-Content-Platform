const router = require("express").Router();
const controller = require("../controllers/auth.controller");
const limits = require("../middleware/rate-limits");

router.post("/register", limits.register, controller.register);
router.post("/verify-email", controller.verifyEmail);
router.post("/login", limits.studentLogin, controller.login);
router.post("/forgot-password", limits.forgotPassword, controller.forgotPassword);
router.post("/reset-password", limits.resetPassword, controller.resetPassword);

module.exports = router;
