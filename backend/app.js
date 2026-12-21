require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/todo_app";

app.use(cors());
app.use(express.json());

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected Successfully!");
    try {
      await mongoose.connection.collection("users").dropIndex("username_1");
    } catch (_) {}
  })
  .catch((err) => console.error("MongoDB Connection Error:", err.message));

const userSchema = new mongoose.Schema(
  {
    organization: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["Student", "Staff", "Admin"],
      default: "Student",
    },
    username: { type: String, required: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);
userSchema.index({ organization: 1, role: 1, username: 1 }, { unique: true });
const User = mongoose.models.User || mongoose.model("User", userSchema);

const taskSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ["High", "Medium", "Low"],
      default: "Medium",
    },
    category: { type: String, default: "Study" },
    dueDate: { type: String, default: "" },
  },
  { timestamps: true }
);
const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Backend API is running" });
});

app.post("/api/register", async (req, res) => {
  try {
    const organization = String(req.body.organization || "").trim();
    const role = String(req.body.role || "Student").trim();
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const inviteCode = String(req.body.inviteCode || "").trim();

    if (!organization || !username || !password) {
      return res.status(400).json({
        message: "Organization, username, and password are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters.",
      });
    }

    if (
      role === "Staff" &&
      inviteCode !== (process.env.STAFF_INVITE_CODE || "STAFF2026")
    ) {
      return res.status(403).json({ message: "Invalid Staff invite code." });
    }

    if (
      role === "Admin" &&
      inviteCode !== (process.env.ADMIN_INVITE_CODE || "ADMIN2026")
    ) {
      return res.status(403).json({ message: "Invalid Admin invite code." });
    }

    const existingUser = await User.findOne({ organization, role, username });
    if (existingUser) {
      return res.status(409).json({
        message: "User already exists for this organization and role.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      organization,
      role,
      username,
      password: hashedPassword,
    });
    await newUser.save();

    return res.status(201).json({
      message: "Registered successfully",
      user: {
        id: newUser._id,
        organization: newUser.organization,
        role: newUser.role,
        username: newUser.username,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "User already exists for this organization and role.",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({
      message: error.message || "Server error during registration.",
    });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const organization = String(req.body.organization || "").trim();
    const role = String(req.body.role || "Student").trim();
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required.",
      });
    }

    const query = { username };
    if (organization) query.organization = organization;
    if (role) query.role = role;

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        organization: user.organization,
        role: user.role,
        username: user.username,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error during login." });
  }
});

app.get("/api/tasks", async (req, res) => {
  try {
    const userId = String(req.query.userId || "").trim();
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const tasks = await Task.find({ userId }).sort({ createdAt: 1 });
    res.json(tasks);
  } catch (error) {
    console.error("Fetch tasks error:", error);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

app.post("/api/tasks", async (req, res) => {
  try {
    const userId = String(req.body.userId || "").trim();
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const created = await Task.create({
      userId,
      title: req.body.title,
      completed: Boolean(req.body.completed),
      priority: req.body.priority || "Medium",
      category: req.body.category || "Study",
      dueDate: req.body.dueDate || "",
    });
    res.status(201).json(created);
  } catch (error) {
    console.error("Create task error:", error);
    res.status(400).json({ message: "Failed to create task" });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const userId = String(req.query.userId || req.body.userId || "").trim();
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const updated = await Task.findOneAndUpdate(
      { _id: req.params.id, userId },
      {
        title: req.body.title,
        completed: Boolean(req.body.completed),
        priority: req.body.priority,
        category: req.body.category,
        dueDate: req.body.dueDate,
      },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: "Task not found" });
    res.json(updated);
  } catch (error) {
    console.error("Update task error:", error);
    res.status(400).json({ message: "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const userId = String(req.query.userId || "").trim();
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, userId });
    if (!deleted) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task deleted" });
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(400).json({ message: "Failed to delete task" });
  }
});

app.use((req, res) => {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
// Existing imports & middleware (express.json(), cors(), mongoose.connect(), auth routes) warach theva

// 1. Task Schema / Model (jar already task.js madhe asel tar he 3 lines skip karun import vapra)
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false },
    priority: { type: String, default: "Medium" },
    category: { type: String, default: "Study" },
    dueDate: { type: String, default: "" },
    userId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);
const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

// 2. GET tasks for a user
app.get("/api/tasks", async (req, res) => {
  try {
    const userId = req.query.userId || req.headers["x-user-id"];
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const tasks = await Task.find({ userId }).sort({ createdAt: -1 });
    return res.status(200).json(tasks);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 3. CREATE task
app.post("/api/tasks", async (req, res) => {
  try {
    const { title, priority, category, dueDate, completed } = req.body;
    const userId = req.body.userId || req.query.userId || req.headers["x-user-id"];
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "title is required" });
    }

    const task = await Task.create({
      title: title.trim(),
      completed: Boolean(completed),
      priority: priority || "Medium",
      category: category || "Study",
      dueDate: dueDate || "",
      userId: String(userId),
    });

    return res.status(201).json(task);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 4. UPDATE task
app.patch("/api/tasks/:id", async (req, res) => {
  try {
    const userId = req.body.userId || req.query.userId || req.headers["x-user-id"];
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const updated = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: String(userId) },
      { $set: req.body },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Task not found" });
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 5. DELETE task
app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const userId = req.query.userId || req.body?.userId || req.headers["x-user-id"];
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const deleted = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: String(userId),
    });
    if (!deleted) return res.status(404).json({ message: "Task not found" });
    return res.status(200).json({ message: "Deleted" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});