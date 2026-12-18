import { useState } from "react";
import "./register.css";

export default function Register({ onSwitchToLogin, onRegisterSuccess }) {
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("Student");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const roles = ["Student", "Staff", "Admin"];
  const API_BASE = "http://localhost:5000";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!organization.trim() || !username.trim() || !password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    if ((role === "Staff" || role === "Admin") && !inviteCode.trim()) {
      setError(`Please enter the ${role} invite code.`);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization: organization.trim(),
          role,
          username: username.trim(),
          password,
          inviteCode: inviteCode.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      if (onRegisterSuccess && data.user) {
        onRegisterSuccess(data.user);
      } else if (onSwitchToLogin) {
        onSwitchToLogin();
      }
    } catch (err) {
      console.error("Register fetch error:", err);
      setError("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">CAMPUS OS • v2.0</div>
        <h1>Create Account</h1>
        <p>
          Register your organization profile and choose your role to get
          started.
        </p>

        <div className="auth-highlights">
          <div className="highlight-card">
            <strong>3 Roles</strong>
            <span>Student, Staff, Admin</span>
          </div>
          <div className="highlight-card">
            <strong>MongoDB</strong>
            <span>Role-Scoped Ready</span>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <h2>Register</h2>
          <p className="subtitle">Select role and fill in your details</p>

          <div className="role-tabs">
            {roles.map((r) => (
              <button
                key={r}
                type="button"
                className={`role-tab ${role === r ? "active" : ""}`}
                onClick={() => {
                  setRole(r);
                  setInviteCode("");
                  setError("");
                }}
              >
                {r}
              </button>
            ))}
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="reg-org">Organization</label>
              <input
                id="reg-org"
                type="text"
                placeholder="e.g. Sandip University"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-username">Username</label>
              <input
                id="reg-username"
                type="text"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Password</label>
              <div className="password-wrapper">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm">Confirm Password</label>
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {(role === "Staff" || role === "Admin") && (
              <div className="form-group">
                <label htmlFor="reg-invite">{role} Invite Code</label>
                <input
                  id="reg-invite"
                  type="password"
                  placeholder={`Enter ${role} invite code`}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  required
                />
              </div>
            )}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Creating account..." : `Register as ${role}`}
            </button>
          </form>

          <p className="switch-text">
            Already have an account?{" "}
            <button
              type="button"
              className="link-btn"
              onClick={onSwitchToLogin}
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}