# PRIVATE DATA - who is signed in, and what each person asked
# This is a second database (app.db). knowledge.db is shared and gets rebuilt again and again,
# app.db is private and stays. Every function needs the number of the user, so nobody sees the
# questions of somebody else.

import hashlib
import json
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path

FILE = Path(__file__).parent / "app.db"
DAYS_SIGNED_IN = 30
GUESTS = {1: "Karin Vogel", 2: "Jonas Berg"}

TABLES = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    visitor TEXT NOT NULL,          -- which browser. Two recruiters who both try "Karin" are two users
    guest INTEGER NOT NULL,         -- which guest: 1 or 2
    UNIQUE (visitor, guest)
);
CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_on TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    result TEXT NOT NULL,           -- the whole answer with its sources, as JSON
    version TEXT NOT NULL,          -- the version of the rules when we asked
    UNIQUE (user_id, question)
);
"""


@contextmanager
def connect():
    """Opens the database, saves the changes at the end and closes it again."""
    db = sqlite3.connect(FILE)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    db.execute("PRAGMA secure_delete = ON")  # deleted conversations are really gone from the file
    try:
        with db:  # saves everything, or nothing if there is an error
            yield db
    finally:
        db.close()


def prepare():
    with connect() as db:
        db.executescript(TABLES)
        # Databases from before step 3.5 do not have this column yet
        if "document" not in [column["name"] for column in db.execute("PRAGMA table_info(questions)")]:
            db.execute("ALTER TABLE questions ADD COLUMN document TEXT NOT NULL DEFAULT ''")


def protect(token):
    """We only store a fingerprint. Whoever steals app.db cannot sign in with it."""
    return hashlib.sha256(token.encode()).hexdigest()


# ---------- Sign in and out ----------

def sign_in(visitor, guest):
    """Returns a secret token. The browser keeps it in a cookie and shows it with every request."""
    token = secrets.token_urlsafe(32)
    today = date.today()
    with connect() as db:
        db.execute("DELETE FROM sessions WHERE expires_on < ?", (today.isoformat(),))
        db.execute("INSERT OR IGNORE INTO users (visitor, guest) VALUES (?, ?)", (protect(visitor), guest))
        user = db.execute("SELECT id FROM users WHERE visitor = ? AND guest = ?",
                          (protect(visitor), guest)).fetchone()
        db.execute("INSERT INTO sessions VALUES (?, ?, ?)",
                   (protect(token), user["id"], (today + timedelta(days=DAYS_SIGNED_IN)).isoformat()))
    return token


def find_user(token):
    """Returns the user of this token, or None."""
    with connect() as db:
        row = db.execute("""SELECT users.id, users.guest FROM sessions JOIN users ON users.id = user_id
                            WHERE token = ? AND expires_on >= ?""",
                         (protect(token or ""), date.today().isoformat())).fetchone()
    return dict(row) if row else None


def sign_out(token):
    with connect() as db:
        db.execute("DELETE FROM sessions WHERE token = ?", (protect(token or ""),))


# ---------- The questions of one person ----------

def save_answer(user_id, question, document, result, version):
    """document: where the person searched. Empty = everywhere."""
    with connect() as db:
        # The same question again: the new answer replaces the old one and moves to the top
        db.execute("DELETE FROM questions WHERE user_id = ? AND question = ?", (user_id, question))
        db.execute("INSERT INTO questions (user_id, question, document, result, version) VALUES (?, ?, ?, ?, ?)",
                   (user_id, question, document, json.dumps(result, ensure_ascii=False), version))


def find_answer(user_id, question, document, version):
    """An old answer only counts while the rules are still the same."""
    with connect() as db:
        row = db.execute("""SELECT result FROM questions
                            WHERE user_id = ? AND question = ? AND document = ? AND version = ?""",
                         (user_id, question, document, version)).fetchone()
    return json.loads(row["result"]) if row else None


def list_questions(user_id):
    """The newest question comes first."""
    with connect() as db:
        rows = db.execute("SELECT * FROM questions WHERE user_id = ? ORDER BY id DESC", (user_id,)).fetchall()
    questions = []
    for row in rows:
        result = json.loads(row["result"])
        questions.append({"id": row["id"], "question": row["question"], "document": row["document"],
                          "info": result["answer"],
                          "status": "answered" if result["found"] else "unknown"})
    return questions


def delete_question(user_id, question_id):
    with connect() as db:
        db.execute("DELETE FROM questions WHERE user_id = ? AND id = ?", (user_id, question_id))


def delete_all_questions(user_id):
    with connect() as db:
        db.execute("DELETE FROM questions WHERE user_id = ?", (user_id,))
