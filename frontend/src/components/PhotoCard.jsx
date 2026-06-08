import { useState } from "react";
import { api } from "../api.js";
import MessageModal from "./MessageModal.jsx";

// A single photo post. Every post shows a "Direct message" button (6A),
// and the owner can modify their photo's description/keywords (4B).
export default function PhotoCard({ photo, auth, onUpdated }) {
  const isOwner = photo.userId === auth.userId;
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState(photo.description);
  const [keywords, setKeywords] = useState(photo.keywords);
  const [error, setError] = useState("");
  const [dmOpen, setDmOpen] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    try {
      await api.updatePhoto(photo.id, description, keywords);
      setEditing(false);
      onUpdated();
    } catch (err) {
      setError(err.message);
    }
  }

  const keywordList = photo.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  return (
    <div className="card photo-card">
      <img className="photo-img" src={photo.url} alt={photo.description || "photo"} />

      <div className="photo-body">
        <div className="photo-meta">
          <span className="avatar small">
            {photo.username.charAt(0).toUpperCase()}
          </span>
          <span className="uploader">{photo.username}</span>
        </div>

        {editing ? (
          <form className="form" onSubmit={handleSave}>
            <label>
              Description
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label>
              Keywords
              <input
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
              />
            </label>
            {error && <p className="error">{error}</p>}
            <div className="form-actions">
              <button className="btn primary" type="submit">
                Save
              </button>
              <button
                className="btn ghost"
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDescription(photo.description);
                  setKeywords(photo.keywords);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            {photo.description && <p className="description">{photo.description}</p>}
            {keywordList.length > 0 && (
              <div className="keywords">
                {keywordList.map((k, i) => (
                  <span className="chip" key={i}>
                    #{k}
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {!editing && (
        <div className="photo-actions">
          {/* Direct message button is shown on every post (6A, 6B). */}
          <button className="btn small" onClick={() => setDmOpen(true)} disabled={isOwner}>
            ✉ Direct message
          </button>
          {isOwner && (
            <button className="btn small ghost" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>
      )}

      {dmOpen && (
        <MessageModal
          title={`Message to ${photo.username}`}
          recipientId={photo.userId}
          onClose={() => setDmOpen(false)}
        />
      )}
    </div>
  );
}
