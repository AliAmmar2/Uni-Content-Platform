const router = require("express").Router();
const controller = require("../controllers/admin-auth.controller");
const {adminOnly} = require("../middleware/auth");
const limits = require("../middleware/rate-limits");

router.post("/login", limits.adminLogin, controller.loginAdmin);
router.put("/update-password", adminOnly, controller.updatePassword);

module.exports = router;
