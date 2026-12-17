const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const Student = require("./backend/models/student");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
connectDB();

// Home API
app.get("/", (req, res) => {
    res.send("Hello! Backend Connected Successfully");
});

// POST API - Save Student Data
app.post("/api/register", async (req, res) => {
    try {
        const student = await Student.create(req.body);

        res.status(201).json({
            message: "Student Registered Successfully!",
            student: student
        });
    } catch (error) {
        res.status(500).json({
            message: "Error Saving Student",
            error: error.message
        });
    }
});

// GET API - Fetch Student Data
app.get("/api/register", async (req, res) => {
    try {
        const students = await Student.find();

        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({
            message: "Error Fetching Students",
            error: error.message
        });
    }
});

// Server Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});