const router = require("express").Router();
const controller = require("../controllers/admin.controller");
const {adminOnly, superAdminOnly} = require("../middleware/auth");

// Normal admins can see and edit only themselves; the controller checks that and role changes.
router.get("/me", adminOnly, controller.getMe);
router.put("/:id", adminOnly, controller.updateAdmin);

router.get("/", superAdminOnly, controller.getAllAdmins);
router.post("/", superAdminOnly, controller.createAdmin);
router.get("/:id", superAdminOnly, controller.getAdminById);
router.delete("/:id", superAdminOnly, controller.deleteAdmin);

module.exports = router;
