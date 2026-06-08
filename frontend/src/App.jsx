import { useEffect, useState, useCallback } from "react";
import { api, getToken, setToken } from "./api.js";
import AuthForm from "./components/AuthForm.jsx";
import UserList from "./components/UserList.jsx";
import PhotoGallery from "./components/PhotoGallery.jsx";
import Inbox from "./components/Inbox.jsx";

export default function App() {
  // A signed-in user is { token, username, userId }, persisted in localStorage.
  const [auth, setAuth] = useState(() => {
    const token = getToken();
    const username = localStorage.getItem("ppg_username");
    const userId = localStorage.getItem("ppg_userId");
    return token ? { token, username, userId: Number(userId) } : null;
  });
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState("gallery"); // "gallery" | "inbox"

  const loadUsers = useCallback(() => {
    api.listUsers().then(setUsers).catch(() => setUsers([]));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function handleSignedIn(result) {
    setToken(result.token);
    localStorage.setItem("ppg_username", result.username);
    localStorage.setItem("ppg_userId", String(result.userId));
    setAuth({ token: result.token, username: result.username, userId: result.userId });
    loadUsers();
  }

  async function handleSignOut() {
    try {
      await api.signout();
    } catch (_) {
      /* ignore network errors on sign out */
    }
    setToken(null);
    localStorage.removeItem("ppg_username");
    localStorage.removeItem("ppg_userId");
    setAuth(null);
    setTab("gallery");
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="brand">📷 Personal Photo Gallery</h1>
        <div className="topbar-right">
          {auth ? (
            <>
              <nav className="tabs">
                <button
                  className={tab === "gallery" ? "tab active" : "tab"}
                  onClick={() => setTab("gallery")}
                >
                  Gallery
                </button>
                <button
                  className={tab === "inbox" ? "tab active" : "tab"}
                  onClick={() => setTab("inbox")}
                >
                  Messages
                </button>
              </nav>
              <span className="welcome">Hi, {auth.username}</span>
              <button className="btn ghost" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : null}
        </div>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <UserList users={users} />
        </aside>

        <section className="content">
          {!auth ? (
            <AuthForm onSignedIn={handleSignedIn} />
          ) : tab === "gallery" ? (
            <PhotoGallery auth={auth} users={users} />
          ) : (
            <Inbox auth={auth} />
          )}
        </section>
      </main>
    </div>
  );
}
