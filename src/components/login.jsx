import { useState } from "react";
import "./login.css";

const ROLES = ["Student", "Staff", "Admin"];
const API_BASE = "http://localhost:5000";

export default function Login({ onLoginSuccess, onSwitchToRegister }) {
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("Student");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization: organization.trim(),
          role,
          username: username.trim(),
          password,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await response.json()
        : { message: "Unexpected server response." };

      if (!response.ok) {
        setError(data.message || "Invalid credentials.");
        return;
      }

      if (onLoginSuccess) {
        onLoginSuccess(
          data.user || {
            organization: organization.trim(),
            role,
            username: username.trim(),
          }
        );
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Sign In</h1>
        <p className="login-subtitle">Select role and enter your credentials</p>

        <div className="role-tabs" role="tablist" aria-label="Select role">
          {ROLES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={role === item}
              className={`role-tab ${role === item ? "active" : ""}`}
              onClick={() => setRole(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="login-org">Organization</label>
            <input
              id="login-org"
              type="text"
              placeholder="e.g. k.k wagh"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="password-wrapper">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Signing in..." : `Sign In as ${role}`}
          </button>
        </form>

        <p className="switch-auth">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            className="link-btn"
            onClick={onSwitchToRegister}
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}