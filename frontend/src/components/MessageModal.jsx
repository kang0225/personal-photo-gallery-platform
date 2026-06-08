import { useState } from "react";
import { api } from "../api.js";

// Compose dialog used for both a new direct message (6B) and a reply (6D).
export default function MessageModal({ title, recipientId, onClose }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSend(e) {
    e.preventDefault();
    setError("");
    try {
      await api.sendMessage(recipientId, content);
      setSent(true);
      setTimeout(onClose, 800);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {sent ? (
          <p className="notice">Message sent!</p>
        ) : (
          <form className="form" onSubmit={handleSend}>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your message…"
              required
            />
            {error && <p className="error">{error}</p>}
            <div className="form-actions">
              <button className="btn primary" type="submit">
                Send
              </button>
              <button className="btn ghost" type="button" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
