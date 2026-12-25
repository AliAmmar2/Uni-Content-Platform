require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db.config");
const errorHandler = require("./middleware/error-handler");

const app = express();

app.set("trust proxy", 1);
app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.get("/health", (req, res) => {
    res.json({status: "OK", timestamp: new Date().toISOString()});
});

app.use("/auth", require("./routes/auth.routes"));
app.use("/admin", require("./routes/admin-auth.routes"));
app.use("/admins", require("./routes/admin.routes"));
app.use("/students", require("./routes/students.routes"));
app.use("/dashboard", require("./routes/dashboard.routes"));
app.use("/faculties", require("./routes/faculty.routes"));
app.use("/majors", require("./routes/major.routes"));
app.use("/courses", require("./routes/course.routes"));
app.use("/announcementCourses", require("./routes/course-announcement.routes"));
app.use("/materials", require("./routes/material.routes"));

app.use((req, res) => {
    res.status(404).json({message: "Route not found"});
});
app.use(errorHandler);

if (require.main === module) {
    const PORT = process.env.PORT || 3000;
    connectDB();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
