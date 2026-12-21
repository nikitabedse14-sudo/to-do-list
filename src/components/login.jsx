import { useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://to-do-list-backend-4x8x.onrender.com";

// Fixed demo/login credentials
const FIXED_EMAIL = "nikita14@gmail.com";
const FIXED_PASS = "123456";
const FIXED_USER_ID = "6b250ccfe4ef50e000000001"; // jar DB madhla exact _id asel tar toch tak

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Student");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const completeLogin = (userObj) => {
    const normalizedUser = {
      _id: userObj?._id || userObj?.id,
      id: userObj?._id || userObj?.id,
      name: userObj?.name || "vishaka",
      email: userObj?.email || email.trim().toLowerCase(),
      role: userObj?.role || role || "Student",
    };

    localStorage.setItem("user", JSON.stringify(normalizedUser));

    if (typeof onLoginSuccess === "function") {
      onLoginSuccess(normalizedUser);
    } else {
      window.location.href = "/";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      setError("Email ani password tak");
      return;
    }

    // 1. Fixed username & password check
    if (cleanEmail === FIXED_EMAIL.toLowerCase() && cleanPass === FIXED_PASS) {
      completeLogin({
        _id: FIXED_USER_ID,
        id: FIXED_USER_ID,
        name: "vishaka",
        email: FIXED_EMAIL,
        role: role || "Student",
      });
      return;
    }

    // 2. Baki users sathi backend login fallback
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPass,
          role,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Invalid credentials");
        return;
      }

      completeLogin(data.user || data);
    } catch {
      setError("Backend connect hot nahiye");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "60px auto", padding: 24 }}>
      <h2>Login</h2>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 12 }}>
          <label>Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          >
            <option value="Student">Student</option>
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
          </select>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Email / Username</label>
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vishaka@demo.com"
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••"
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </div>

        {error && <p style={{ color: "red", marginBottom: 12 }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: 10, cursor: "pointer" }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}