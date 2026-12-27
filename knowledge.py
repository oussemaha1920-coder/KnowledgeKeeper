# STEP 1.3 - Build the knowledge base
# Takes the saved results from analyzer.py and stores them in a database (knowledge.db).
# This file never uses the AI, so it is free.

import json
import re
import sqlite3
from pathlib import Path

from analyzer import prepare
from reader import FOLDER, read_file

DATABASE = Path(__file__).parent / "knowledge.db"
INTERVIEWS = Path(__file__).parent / "interviews"
ASKED = Path(__file__).parent / "asked_questions.json"

# These are not real groups. A rule for "everyone" must never be hidden from anybody.
EVERYONE = {"", "all", "everyone", "everybody", "all employees", "all colleagues", "all staff",
            "alle", "jeder", "alle mitarbeitenden", "alle mitarbeiter", "alle beschäftigten"}


def is_everyone(group):
    return group.strip().lower() in EVERYONE


def is_interview(fact):
    """The source of an interview is stored as "Interview <name>, <day>"."""
    return fact["document"].startswith("Interview ") and bool(re.fullmatch(r"\d{4}-\d\d-\d\d", fact["location"]))


def get_source(fact):
    """The name of the source that everybody may see. An expert is only named if they want it."""
    if is_interview(fact):
        return fact["document"].replace("Interview ", "Interview with ", 1) if fact["show_name"] else "Interview"
    return fact["document"]

# One table for each kind of knowledge
TABLES = """
BEGIN;
DROP TABLE IF EXISTS sections;
DROP TABLE IF EXISTS facts;
DROP TABLE IF EXISTS terms;
DROP TABLE IF EXISTS relationships;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS expert_links;

CREATE TABLE sections (document TEXT, location TEXT, text TEXT);
CREATE TABLE facts (
    id INTEGER PRIMARY KEY,
    topic TEXT, aspect TEXT, statement TEXT, reason TEXT,
    valid_from TEXT, valid_until TEXT, date_source TEXT,
    conditions TEXT, decided INTEGER,
    document TEXT, location TEXT, quote TEXT, quote_found INTEGER,
    show_name INTEGER  -- only for interviews: does the expert want to be named?
);
CREATE TABLE terms (term TEXT, explanation TEXT, document TEXT);
CREATE TABLE relationships (source TEXT, relation TEXT, target TEXT, document TEXT);
CREATE TABLE questions (question TEXT, document TEXT, location TEXT, quote TEXT);
CREATE TABLE expert_links (new_id INTEGER, old_id INTEGER);
"""


def load_asked_questions():
    """Questions of employees that the knowledge base could not answer (see ask.py)."""
    return json.loads(ASKED.read_text(encoding="utf-8")) if ASKED.exists() else []


def connect():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row  # lets us write row["topic"] instead of row[1]
    return db


def store(db, name, sections, result):
    """Writes the knowledge of one document into the tables."""
    db.executemany("INSERT INTO sections VALUES (?, ?, ?)",
                   [(name, location, text) for location, text in sections])
    db.executemany(
        """INSERT INTO facts (topic, aspect, statement, reason, valid_from, valid_until,
                              date_source, conditions, decided,
                              document, location, quote, quote_found, show_name)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        [(f["topic"], f["aspect"], f["statement"], f["reason"], f["valid_from"], f["valid_until"],
          f["date_source"],
          json.dumps({c["name"]: c["value"] for c in f["conditions"]
                      if not is_everyone(c["value"])}, ensure_ascii=False),
          f["decided"],
          name, f["location"], f["quote"], f["quote_found"], f.get("show_name", False)) for f in result["facts"]])
    db.executemany("INSERT INTO terms VALUES (?, ?, ?)",
                   [(t["term"], t["explanation"], name) for t in result["terms"]])
    db.executemany("INSERT INTO relationships VALUES (?, ?, ?, ?)",
                   [(r["source"], r["relation"], r["target"], name) for r in result["relationships"]])
    db.executemany("INSERT INTO questions VALUES (?, ?, ?, ?)",
                   [(q["question"], name, q["location"], q["quote"]) for q in result["open_questions"]])


def store_interviews(db):
    """Adds what experts told us in interviews. This was already approved by the expert."""
    for file in sorted(INTERVIEWS.glob("*.json")):
        interview = json.loads(file.read_text(encoding="utf-8"))
        name = f"Interview {interview['expert']}"
        for answer in interview["answers"]:
            for fact in answer["facts"]:
                store(db, name, [], {"facts": [fact], "terms": [], "relationships": [],
                                     "open_questions": []})
                new_id = db.execute("SELECT MAX(id) FROM facts").fetchone()[0]
                for old in fact["replaces"]:
                    row = db.execute(
                        "SELECT id FROM facts WHERE document = ? AND (statement = ? OR quote = ?)",
                        (old["document"], old["statement"], old["quote"])).fetchone()
                    if row:
                        db.execute("INSERT INTO expert_links VALUES (?, ?)", (new_id, row["id"]))
                    else:
                        print(f"WARNING: old fact not found any more: {old['statement']}")
        print(f"STORED  {name}")


def build():
    """Builds the database from zero, so deleted documents disappear from it too.

    BEGIN in TABLES and commit() at the end mean: the website sees the old version
    until the new one is complete."""
    db = connect()
    db.executescript(TABLES)
    documents = []
    for path in sorted(p for p in FOLDER.rglob("*") if p.is_file()):
        name = path.relative_to(FOLDER).as_posix()
        try:
            _, result_file = prepare(path)
            if not result_file.exists():
                print(f"MISSING {name}: run analyzer.py first")
                continue
            result = json.loads(result_file.read_text(encoding="utf-8"))
            documents.append((name, read_file(path), result))
        except Exception as error:
            print(f"SKIPPED {name}: {error}")

    for name, sections, result in documents:
        store(db, name, sections, result)
        print(f"STORED  {name}")
    store_interviews(db)
    db.commit()
    db.close()


def show():
    db = connect()
    print()
    for table in ("sections", "facts", "terms", "relationships", "questions"):
        count = db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        print(f"{table}: {count}")

    topic = None
    for row in db.execute("SELECT * FROM facts ORDER BY topic, valid_from"):
        if row["topic"] != topic:
            topic = row["topic"]
            print(f"\n{topic}")
        print(f"  {row['valid_from'] or 'no date   '} | {row['statement']}")
        print(f"             | {row['document']}, {row['location']} {row['conditions']}")
    db.close()


if __name__ == "__main__":
    build()
    show()
