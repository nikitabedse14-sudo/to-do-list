const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    name: String,
    email: String,
    mobile: String,
    course: String,
    age: Number,
    address: String,
    gender: String,
    college: String,
    city: String
}, { timestamps: true });

module.exports = mongoose.model("Student", studentSchema);