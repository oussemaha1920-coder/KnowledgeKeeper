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
GUESTS = {1: "Guest expert", 2: "Guest colleague"}  # to try the tool without an account

TABLES = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    visitor TEXT NOT NULL,          -- fingerprint of the Google account, or of the browser of a guest
    guest INTEGER NOT NULL,         -- 1 or 2 = which guest, 0 = Google account
    name TEXT NOT NULL DEFAULT '',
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
CREATE TABLE IF NOT EXISTS results (
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    module TEXT NOT NULL,
    level TEXT NOT NULL,
    score REAL NOT NULL,            -- the best result, 1 = everything right
    facts TEXT NOT NULL,            -- which rules the module taught at that time, as JSON
    PRIMARY KEY (user_id, module, level)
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
        # Older databases do not have these columns yet
        for table, column in (("questions", "document"), ("users", "name")):
            if column not in [row["name"] for row in db.execute(f"PRAGMA table_info({table})")]:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {column} TEXT NOT NULL DEFAULT ''")


def protect(token):
    """We only store a fingerprint. Whoever steals app.db cannot sign in with it."""
    return hashlib.sha256(token.encode()).hexdigest()


# ---------- Sign in and out ----------

def sign_in(identity, guest, name):
    """Returns a secret token. The browser keeps it in a cookie and shows it with every request.

    identity: the number of this browser (guests) or of the Google account. guest: 0 = Google account."""
    token = secrets.token_urlsafe(32)
    today = date.today()
    with connect() as db:
        db.execute("DELETE FROM sessions WHERE expires_on < ?", (today.isoformat(),))
        db.execute("""INSERT INTO users (visitor, guest, name) VALUES (?, ?, ?)
                      ON CONFLICT (visitor, guest) DO UPDATE SET name = excluded.name""",
                   (protect(identity), guest, name))
        user = db.execute("SELECT id FROM users WHERE visitor = ? AND guest = ?",
                          (protect(identity), guest)).fetchone()
        db.execute("INSERT INTO sessions VALUES (?, ?, ?)",
                   (protect(token), user["id"], (today + timedelta(days=DAYS_SIGNED_IN)).isoformat()))
    return token


def find_user(token):
    """Returns the user of this token, or None."""
    with connect() as db:
        row = db.execute("""SELECT users.id, users.guest, users.name FROM sessions JOIN users ON users.id = user_id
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


# ---------- The quiz results of one person ----------

def save_result(user_id, module, level, score, facts):
    """Only the best result counts."""
    old = load_results(user_id, level).get(module)
    if old and old["score"] > score:
        return
    with connect() as db:
        db.execute("INSERT OR REPLACE INTO results VALUES (?, ?, ?, ?, ?)",
                   (user_id, module, level, score, json.dumps(facts)))


def load_results(user_id, level):
    """Returns {module: {"score": 0.75, "facts": [...]}}"""
    with connect() as db:
        rows = db.execute("SELECT * FROM results WHERE user_id = ? AND level = ?", (user_id, level)).fetchall()
    return {row["module"]: {"score": row["score"], "facts": json.loads(row["facts"])} for row in rows}
