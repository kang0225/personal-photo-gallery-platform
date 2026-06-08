import { useEffect, useState, useCallback } from "react";
import { api } from "../api.js";
import MessageModal from "./MessageModal.jsx";

// Inbox: the list of messages sent to the signed-in user (6C),
// each with reply (6D) and delete (6E) buttons.
export default function Inbox() {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [replyTo, setReplyTo] = useState(null); // { id, senderName }

  const load = useCallback(() => {
    api
      .inbox()
      .then(setMessages)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(id) {
    setError("");
    try {
      await api.deleteMessage(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h2>Messages ({messages.length})</h2>
      {error && <p className="error">{error}</p>}

      {messages.length === 0 ? (
        <p className="muted">No messages yet.</p>
      ) : (
        <ul className="message-list">
          {messages.map((m) => (
            <li key={m.id} className="message">
              <div className="message-head">
                <span className="avatar small">
                  {m.senderName.charAt(0).toUpperCase()}
                </span>
                <strong>{m.senderName}</strong>
                <span className="muted time">
                  {new Date(m.createdAt * 1000).toLocaleString()}
                </span>
              </div>
              <p className="message-body">{m.content}</p>
              <div className="message-actions">
                <button
                  className="btn small"
                  onClick={() => setReplyTo({ id: m.senderId, senderName: m.senderName })}
                >
                  Reply
                </button>
                <button
                  className="btn small ghost"
                  onClick={() => handleDelete(m.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {replyTo && (
        <MessageModal
          title={`Reply to ${replyTo.senderName}`}
          recipientId={replyTo.id}
          onClose={() => setReplyTo(null)}
        />
      )}
    </div>
  );
}
