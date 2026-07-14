import { Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import VideoList from "./pages/VideoList";
import VideoPlayer from "./pages/VideoPlayer";
import Login from "./pages/Login";

function Header() {
  const { user, setUser } = useAuth();
  const location = useLocation();
  const initials = user ? user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase() : "";

  return (
    <header className="site-header">
      <Link to="/" className="wordmark">
        <span className="ribbon" /> Marginalia
      </Link>
      <nav className="nav-links">
        <Link to="/" className={location.pathname === "/" ? "active" : ""}>
          Library
        </Link>
      </nav>
      {user ? (
        <div className="user-chip">
          <span className="user-avatar">{initials}</span>
          {user.name}
          <button className="link-btn" onClick={() => setUser(null)}>
            Sign out
          </button>
        </div>
      ) : (
        <Link to="/login" className="link-btn">
          Sign in
        </Link>
      )}
    </header>
  );
}

function RequireAuth({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <VideoList />
              </RequireAuth>
            }
          />
          <Route
            path="/watch/:id"
            element={
              <RequireAuth>
                <VideoPlayer />
              </RequireAuth>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
