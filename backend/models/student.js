const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: { type: String },
    mobile: { type: String },
    course: { type: String },
    age: { type: Number },
    address: { type: String },
    gender: { type: String },
    college: { type: String },
    city: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);