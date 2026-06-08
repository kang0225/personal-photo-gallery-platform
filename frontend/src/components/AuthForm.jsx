import { useState } from "react";
import { api } from "../api.js";

// Handles both sign up and sign in (requirement 1).
export default function AuthForm({ onSignedIn }) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      if (mode === "signup") {
        await api.signup(username, password);
        setNotice("Signed up! You can sign in now.");
        setMode("signin");
        setPassword("");
      } else {
        const result = await api.signin(username, password);
        onSignedIn(result);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card auth-card">
      <h2>{mode === "signin" ? "Sign in" : "Sign up"}</h2>
      <p className="muted">
        Sign in to view photos, upload your own, and send direct messages.
      </p>

      <form onSubmit={handleSubmit} className="form">
        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
          />
        </label>

        {error && <p className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}

        <button className="btn primary" type="submit">
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="switch">
        {mode === "signin" ? "No account yet?" : "Already have an account?"}{" "}
        <button
          className="link"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError("");
            setNotice("");
          }}
        >
          {mode === "signin" ? "Sign up" : "Sign in"}
        </button>
      </p>
    </div>
  );
}
