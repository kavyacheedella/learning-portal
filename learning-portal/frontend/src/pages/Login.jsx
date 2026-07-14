import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("demo@student.com");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState("");
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const user =
        mode === "login" ? await api.login({ email, password }) : await api.signup({ name, email, password });
      setUser(user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="eyebrow">{mode === "login" ? "Welcome back" : "Create account"}</div>
      <h1>{mode === "login" ? "Sign in to Marginalia" : "Join Marginalia"}</h1>
      <p className="subtext" style={{ marginBottom: 20 }}>
        {mode === "login" ? "Pick up right where you left off." : "Track bookmarks and progress across every video."}
      </p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={submit}>
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={4}
          />
        </div>
        <button className="full-btn" type="submit">
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      <div className="switch-line">
        {mode === "login" ? (
          <>
            New here? <button onClick={() => setMode("signup")}>Create an account</button>
          </>
        ) : (
          <>
            Already have an account? <button onClick={() => setMode("login")}>Sign in</button>
          </>
        )}
      </div>

      <div className="demo-hint">demo@student.com / demo1234 — seeded account, ready to use</div>
    </div>
  );
}
