"""
Personal Photo Gallery - Backend API (Flask + SQLite)

Implements ONLY the functional requirements:
  1. Sign up / sign in / sign out
  2. Signed users see the user list and all photos
  3. Non-signed users see only the user list
  4. Signed users upload photos (description + keywords); owners can modify them
  5. Keyword search over photos
  6. Direct messages: send to a post's uploader, inbox list, reply, delete
"""

import os
import sqlite3
import secrets
import time

from flask import Flask, request, jsonify, g, send_from_directory, abort
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "gallery.db")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

os.makedirs(UPLOAD_DIR, exist_ok=True)

app = Flask(__name__)
CORS(app)

# In-memory session store: token -> user_id
SESSIONS = {}


# --------------------------------------------------------------------------- #
# Database helpers
# --------------------------------------------------------------------------- #
def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id        INTEGER PRIMARY KEY AUTOINCREMENT,
            username  TEXT UNIQUE NOT NULL,
            password  TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS photos (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     INTEGER NOT NULL,
            filename    TEXT NOT NULL,
            description TEXT,
            keywords    TEXT,
            created_at  REAL NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        );

        CREATE TABLE IF NOT EXISTS messages (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id    INTEGER NOT NULL,
            recipient_id INTEGER NOT NULL,
            content      TEXT NOT NULL,
            created_at   REAL NOT NULL,
            FOREIGN KEY (sender_id)    REFERENCES users (id),
            FOREIGN KEY (recipient_id) REFERENCES users (id)
        );
        """
    )
    db.commit()
    db.close()


# --------------------------------------------------------------------------- #
# Auth helpers
# --------------------------------------------------------------------------- #
def current_user():
    """Return the user row for the bearer token, or None."""
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    token = auth[len("Bearer "):]
    user_id = SESSIONS.get(token)
    if user_id is None:
        return None
    db = get_db()
    return db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


def require_user():
    user = current_user()
    if user is None:
        abort(401, description="Sign in required.")
    return user


@app.errorhandler(401)
def handle_401(err):
    return jsonify(error=err.description), 401


@app.errorhandler(403)
def handle_403(err):
    return jsonify(error=err.description), 403


@app.errorhandler(404)
def handle_404(err):
    return jsonify(error=err.description), 404


# --------------------------------------------------------------------------- #
# 1. Sign up / sign in / sign out
# --------------------------------------------------------------------------- #
@app.post("/api/signup")
def signup():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if not username or not password:
        return jsonify(error="Username and password are required."), 400

    db = get_db()
    exists = db.execute(
        "SELECT 1 FROM users WHERE username = ?", (username,)
    ).fetchone()
    if exists:
        return jsonify(error="Username already taken."), 409

    db.execute(
        "INSERT INTO users (username, password) VALUES (?, ?)",
        (username, generate_password_hash(password)),
    )
    db.commit()
    return jsonify(message="Signed up successfully."), 201


@app.post("/api/signin")
def signin():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    db = get_db()
    user = db.execute(
        "SELECT * FROM users WHERE username = ?", (username,)
    ).fetchone()
    if user is None or not check_password_hash(user["password"], password):
        return jsonify(error="Invalid username or password."), 401

    token = secrets.token_hex(16)
    SESSIONS[token] = user["id"]
    return jsonify(token=token, username=user["username"], userId=user["id"])


@app.post("/api/signout")
def signout():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        SESSIONS.pop(auth[len("Bearer "):], None)
    return jsonify(message="Signed out.")


# --------------------------------------------------------------------------- #
# 2 & 3. User list (public)
# --------------------------------------------------------------------------- #
@app.get("/api/users")
def list_users():
    db = get_db()
    rows = db.execute("SELECT id, username FROM users ORDER BY username").fetchall()
    return jsonify([dict(r) for r in rows])


# --------------------------------------------------------------------------- #
# 4 & 5. Photos: list (signed only), search, upload, modify
# --------------------------------------------------------------------------- #
def serialize_photo(row):
    return {
        "id": row["id"],
        "userId": row["user_id"],
        "username": row["username"],
        "filename": row["filename"],
        "url": f"/api/uploads/{row['filename']}",
        "description": row["description"] or "",
        "keywords": row["keywords"] or "",
        "createdAt": row["created_at"],
    }


@app.get("/api/photos")
def list_photos():
    require_user()  # Non-signed users cannot see photos (4A)
    keyword = (request.args.get("keyword") or "").strip()

    db = get_db()
    query = (
        "SELECT p.*, u.username FROM photos p "
        "JOIN users u ON u.id = p.user_id "
    )
    params = ()
    if keyword:
        query += "WHERE p.keywords LIKE ? "
        params = (f"%{keyword}%",)
    query += "ORDER BY p.created_at DESC"

    rows = db.execute(query, params).fetchall()
    return jsonify([serialize_photo(r) for r in rows])


@app.post("/api/photos")
def upload_photo():
    user = require_user()  # Non-signed users cannot upload (4A)

    if "image" not in request.files:
        return jsonify(error="An image file is required."), 400
    file = request.files["image"]
    if not file.filename:
        return jsonify(error="An image file is required."), 400

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify(error="Unsupported image type."), 400

    filename = f"{secrets.token_hex(8)}.{ext}"
    file.save(os.path.join(UPLOAD_DIR, secure_filename(filename)))

    description = (request.form.get("description") or "").strip()
    keywords = (request.form.get("keywords") or "").strip()

    db = get_db()
    cur = db.execute(
        "INSERT INTO photos (user_id, filename, description, keywords, created_at) "
        "VALUES (?, ?, ?, ?, ?)",
        (user["id"], filename, description, keywords, time.time()),
    )
    db.commit()
    row = db.execute(
        "SELECT p.*, u.username FROM photos p JOIN users u ON u.id = p.user_id "
        "WHERE p.id = ?",
        (cur.lastrowid,),
    ).fetchone()
    return jsonify(serialize_photo(row)), 201


@app.put("/api/photos/<int:photo_id>")
def update_photo(photo_id):
    user = require_user()
    db = get_db()
    photo = db.execute("SELECT * FROM photos WHERE id = ?", (photo_id,)).fetchone()
    if photo is None:
        abort(404, description="Photo not found.")
    if photo["user_id"] != user["id"]:
        abort(403, description="You can modify only your own photos.")

    data = request.get_json(silent=True) or {}
    description = (data.get("description") or "").strip()
    keywords = (data.get("keywords") or "").strip()
    db.execute(
        "UPDATE photos SET description = ?, keywords = ? WHERE id = ?",
        (description, keywords, photo_id),
    )
    db.commit()
    row = db.execute(
        "SELECT p.*, u.username FROM photos p JOIN users u ON u.id = p.user_id "
        "WHERE p.id = ?",
        (photo_id,),
    ).fetchone()
    return jsonify(serialize_photo(row))


@app.get("/api/uploads/<path:filename>")
def serve_upload(filename):
    return send_from_directory(UPLOAD_DIR, filename)


# --------------------------------------------------------------------------- #
# 6. Direct messages: send, inbox, reply, delete
# --------------------------------------------------------------------------- #
def serialize_message(row):
    return {
        "id": row["id"],
        "senderId": row["sender_id"],
        "senderName": row["sender_name"],
        "content": row["content"],
        "createdAt": row["created_at"],
    }


@app.post("/api/messages")
def send_message():
    """Send a direct message to another user (a post's uploader, or a reply)."""
    user = require_user()
    data = request.get_json(silent=True) or {}
    recipient_id = data.get("recipientId")
    content = (data.get("content") or "").strip()
    if not recipient_id or not content:
        return jsonify(error="Recipient and message content are required."), 400

    db = get_db()
    recipient = db.execute(
        "SELECT 1 FROM users WHERE id = ?", (recipient_id,)
    ).fetchone()
    if recipient is None:
        return jsonify(error="Recipient not found."), 404

    db.execute(
        "INSERT INTO messages (sender_id, recipient_id, content, created_at) "
        "VALUES (?, ?, ?, ?)",
        (user["id"], recipient_id, content, time.time()),
    )
    db.commit()
    return jsonify(message="Message sent."), 201


@app.get("/api/messages")
def inbox():
    """List messages sent to the signed-in user (6C)."""
    user = require_user()
    db = get_db()
    rows = db.execute(
        "SELECT m.*, u.username AS sender_name FROM messages m "
        "JOIN users u ON u.id = m.sender_id "
        "WHERE m.recipient_id = ? ORDER BY m.created_at DESC",
        (user["id"],),
    ).fetchall()
    return jsonify([serialize_message(r) for r in rows])


@app.delete("/api/messages/<int:message_id>")
def delete_message(message_id):
    """Delete a message sent to the signed-in user (6E)."""
    user = require_user()
    db = get_db()
    msg = db.execute(
        "SELECT * FROM messages WHERE id = ?", (message_id,)
    ).fetchone()
    if msg is None:
        abort(404, description="Message not found.")
    if msg["recipient_id"] != user["id"]:
        abort(403, description="You can delete only your own messages.")
    db.execute("DELETE FROM messages WHERE id = ?", (message_id,))
    db.commit()
    return jsonify(message="Message deleted.")


if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=5000, debug=True)
