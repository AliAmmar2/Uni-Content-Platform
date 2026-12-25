const router = require("express").Router();
const {getDashboard} = require("../controllers/dashboard.controller");
const {studentOnly} = require("../middleware/auth");

router.get("/", studentOnly, getDashboard);

module.exports = router;
