import { useState, useEffect } from "react";
import Login from "./components/login";
import Register from "./components/register";
import "./App.css";

function App() {
  // Auth / View State
  const [authUser, setAuthUser] = useState(() => {
    const saved = localStorage.getItem("authUser");
    return saved ? JSON.parse(saved) : null;
  });
  const [authView, setAuthView] = useState("login"); // "login" | "register"

  // To-Do State
  const [task, setTask] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [category, setCategory] = useState("Study");
  const [dueDate, setDueDate] = useState("");
  const [search, setSearch] = useState("");

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("All");

  // Permanent Dark Mode
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("darkMode") === "true"
  );
const API_URL = "https://to-do-list-backend-4x8x.onrender.com/api/tasks";

  useEffect(() => {
    localStorage.setItem("darkMode", String(darkMode));
  }, [darkMode]);

  const formatTask = (item) => ({
    id: item._id,
    text: item.title,
    completed: item.completed,
    priority: item.priority || "Medium",
    category: item.category || "Study",
    dueDate: item.dueDate || "",
  });

  // GET Tasks (only when logged in)
  useEffect(() => {
    if (!authUser) return;

    const fetchTasks = async () => {
      try {
        setLoading(true);
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error("Failed to fetch tasks");
        const data = await response.json();
        setTasks(data.map(formatTask));
      } catch (error) {
        console.error("Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [authUser]);

  const handleLoginSuccess = (userData) => {
    setAuthUser(userData);
    localStorage.setItem("authUser", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setAuthUser(null);
    localStorage.removeItem("authUser");
    setAuthView("login");
  };

  // Show Login / Register screen before Dashboard
  if (!authUser) {
    if (authView === "register") {
      return (
        <Register
          onSwitchToLogin={() => setAuthView("login")}
          onRegisterSuccess={handleLoginSuccess}
        />
      );
    }

    return (
      <Login
        onLoginSuccess={handleLoginSuccess}
        onSwitchToRegister={() => setAuthView("register")}
      />
    );
  }

  // ADD / UPDATE TASK
  const addTask = async () => {
    if (!task.trim()) {
      alert("Please enter a task");
      return;
    }

    const isEditing = editId !== null;

    try {
      const existingTask = tasks.find((item) => item.id === editId);
      if (isEditing && !existingTask) throw new Error("Task not found");

      const response = await fetch(
        isEditing ? `${API_URL}/${editId}` : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: task,
            completed: isEditing ? existingTask.completed : false,
            priority,
            category,
            dueDate,
          }),
        }
      );

      if (!response.ok) throw new Error("Failed to save task");

      const savedTask = await response.json();
      const formattedTask = formatTask(savedTask);

      if (isEditing) {
        setTasks((previous) =>
          previous.map((item) => (item.id === editId ? formattedTask : item))
        );
        alert("Task updated successfully!");
      } else {
        setTasks((previous) => [...previous, formattedTask]);
        alert("Task added successfully!");
      }

      resetForm();
    } catch (error) {
      console.error("Save Error:", error);
      alert("Unable to save task. Please try again.");
    }
  };

  const resetForm = () => {
    setTask("");
    setPriority("Medium");
    setCategory("Study");
    setDueDate("");
    setEditId(null);
  };

  const editTask = (item) => {
    setTask(item.text);
    setPriority(item.priority);
    setCategory(item.category);
    setDueDate(item.dueDate);
    setEditId(item.id);
  };

  const deleteTask = async (id) => {
    if (!window.confirm("Delete this task?")) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete task");

      setTasks((previous) => previous.filter((item) => item.id !== id));
      if (editId === id) resetForm();
      alert("Task deleted successfully!");
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Unable to delete task.");
    }
  };

  const completeTask = async (id) => {
    const selectedTask = tasks.find((item) => item.id === id);
    if (!selectedTask) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selectedTask.text,
          completed: !selectedTask.completed,
          priority: selectedTask.priority,
          category: selectedTask.category,
          dueDate: selectedTask.dueDate,
        }),
      });

      if (!response.ok) throw new Error("Failed to update task");

      const updatedTask = formatTask(await response.json());
      setTasks((previous) =>
        previous.map((item) => (item.id === id ? updatedTask : item))
      );
    } catch (error) {
      console.error("Complete Error:", error);
      alert("Unable to update task.");
    }
  };

  const clearAllTasks = async () => {
    if (tasks.length === 0) return;
    if (!window.confirm("Delete all tasks?")) return;

    try {
      const results = await Promise.all(
        tasks.map((item) => fetch(`${API_URL}/${item.id}`, { method: "DELETE" }))
      );
      if (results.some((response) => !response.ok)) {
        throw new Error("Some tasks could not be deleted");
      }

      setTasks([]);
      resetForm();
      setFilter("All");
      setSearch("");
      alert("All tasks deleted successfully!");
    } catch (error) {
      console.error("Clear Error:", error);
      alert("Unable to delete all tasks.");
    }
  };

  const getDeadlineStatus = (item) => {
    if (!item.dueDate || item.completed) return "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadline = new Date(item.dueDate + "T00:00:00");
    if (deadline < today) return "Overdue";
    if (deadline.getTime() === today.getTime()) return "Due Today";
    return "Upcoming";
  };

  const filteredTasks = tasks.filter((item) => {
    const matchesSearch = item.text.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === "All" ||
      (filter === "Active" && !item.completed) ||
      (filter === "Completed" && item.completed);
    return matchesSearch && matchesFilter;
  });

  const priorityOrder = { High: 1, Medium: 2, Low: 3 };

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const difference = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (difference !== 0) return difference;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  const totalTasks = tasks.length;
  const completedCount = tasks.filter((item) => item.completed).length;
  const activeCount = totalTasks - completedCount;
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedCount / totalTasks) * 100);
  const highCount = tasks.filter((item) => item.priority === "High").length;
  const mediumCount = tasks.filter((item) => item.priority === "Medium").length;
  const lowCount = tasks.filter((item) => item.priority === "Low").length;
  const overdueCount = tasks.filter(
    (item) => getDeadlineStatus(item) === "Overdue"
  ).length;
  const upcomingCount = tasks.filter(
    (item) => getDeadlineStatus(item) === "Upcoming"
  ).length;

  return (
    <div className={`container ${darkMode ? "dark-mode" : ""}`}>
      {/* HEADER */}
      <div className="header-section">
        <div>
          <h1>My To-Do List</h1>
          <small>
            {authUser.username} ({authUser.role})
          </small>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            className="theme-toggle"
            onClick={() => setDarkMode((previous) => !previous)}
          >
            {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>

          <button className="delete-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {/* PRIORITY SUMMARY */}
      <div className="priority-summary">
        <div className="priority-card high-card">
          <h3>High Priority</h3>
          <p>{highCount}</p>
        </div>
        <div className="priority-card medium-card">
          <h3>Medium Priority</h3>
          <p>{mediumCount}</p>
        </div>
        <div className="priority-card low-card">
          <h3>Low Priority</h3>
          <p>{lowCount}</p>
        </div>
      </div>

      {/* ANALYTICS DASHBOARD */}
      <h2 className="analytics-title">📊 Analytics Dashboard</h2>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>Total Tasks</h3>
          <p>{totalTasks}</p>
        </div>
        <div className="analytics-card">
          <h3>Completed</h3>
          <p>{completedCount}</p>
        </div>
        <div className="analytics-card">
          <h3>Active Tasks</h3>
          <p>{activeCount}</p>
        </div>
        <div className="analytics-card">
          <h3>Overdue</h3>
          <p>{overdueCount}</p>
        </div>
      </div>

      {/* PROGRESS */}
      <div className="progress-section">
        <h3>Overall Progress</h3>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
        <p>{completionPercentage}% Completed</p>
      </div>

      {/* DEADLINE SUMMARY */}
      <div className="deadline-summary">
        <p>📅 Upcoming Tasks: <strong>{upcomingCount}</strong></p>
        <p>⚠️ Overdue Tasks: <strong>{overdueCount}</strong></p>
      </div>

      {/* TASK INPUT */}
      <div className="input-box">
        <input
          type="text"
          placeholder="Enter your task..."
          value={task}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTask()}
        />
        <button onClick={addTask}>
          {editId !== null ? "Update Task" : "Add Task"}
        </button>
      </div>

      {/* PRIORITY */}
      <div className="priority-box">
        <label>Priority:</label>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* CATEGORY */}
      <div className="category-box">
        <label>Category:</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Study">Study</option>
          <option value="Work">Work</option>
          <option value="Personal">Personal</option>
          <option value="Shopping">Shopping</option>
          <option value="Fitness">Fitness</option>
        </select>
      </div>

      {/* DUE DATE */}
      <div className="date-box">
        <label>Due Date:</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>

      {/* SEARCH */}
      <input
        className="search-input"
        type="text"
        placeholder="Search your tasks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* FILTER */}
      <div className="filter-buttons">
        {["All", "Active", "Completed"].map((f) => (
          <button
            key={f}
            className={filter === f ? "active-filter" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {/* CLEAR ALL */}
      <button
        className="clear-btn"
        onClick={clearAllTasks}
        disabled={tasks.length === 0}
      >
        Clear All Tasks
      </button>

      {/* TASK LIST */}
      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <>
          <ul>
            {sortedTasks.map((item) => {
              const deadlineStatus = getDeadlineStatus(item);

              return (
                <li key={item.id}>
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => completeTask(item.id)}
                  />

                  <div className="task-details">
                    <span className={item.completed ? "completed" : ""}>
                      {item.text}
                      <span
                        className={`priority-tag ${item.priority.toLowerCase()}`}
                      >
                        {item.priority}
                      </span>
                    </span>

                    <small>Category: {item.category}</small>
                    <small>Due: {item.dueDate || "No deadline"}</small>

                    {deadlineStatus && (
                      <small
                        className={`deadline-status ${deadlineStatus
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {deadlineStatus}
                      </small>
                    )}
                  </div>

                  <button className="edit-btn" onClick={() => editTask(item)}>
                    Edit
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => deleteTask(item.id)}
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>

          {filteredTasks.length === 0 && (
            <p className="empty">No tasks found!</p>
          )}
        </>
      )}
    </div>
  );
}

export default App;
