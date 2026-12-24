# STEP 1.3 - Build the knowledge base
# Takes the saved results from analyzer.py and stores them in a database (knowledge.db).
# This file never uses the AI, so it is free.

import json
import sqlite3
from pathlib import Path

from analyzer import load_matches, prepare
from reader import FOLDER, read_file

DATABASE = Path(__file__).parent / "knowledge.db"

# One table for each kind of knowledge
TABLES = """
DROP TABLE IF EXISTS sections;
DROP TABLE IF EXISTS facts;
DROP TABLE IF EXISTS terms;
DROP TABLE IF EXISTS relationships;

CREATE TABLE sections (document TEXT, location TEXT, text TEXT);
CREATE TABLE facts (
    id INTEGER PRIMARY KEY,
    topic TEXT, aspect TEXT, statement TEXT,
    valid_from TEXT, valid_until TEXT, date_source TEXT,
    conditions TEXT,
    document TEXT, location TEXT, quote TEXT, quote_found INTEGER
);
CREATE TABLE terms (term TEXT, explanation TEXT, document TEXT);
CREATE TABLE relationships (source TEXT, relation TEXT, target TEXT, document TEXT);
"""


def connect():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row  # lets us write row["topic"] instead of row[1]
    return db


def store(db, name, sections, result):
    """Writes the knowledge of one document into the four tables."""
    db.executemany("INSERT INTO sections VALUES (?, ?, ?)",
                   [(name, location, text) for location, text in sections])
    db.executemany(
        """INSERT INTO facts (topic, aspect, statement, valid_from, valid_until,
                              date_source, conditions,
                              document, location, quote, quote_found)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        [(f["topic"], f["aspect"], f["statement"], f["valid_from"], f["valid_until"],
          f["date_source"],
          json.dumps({c["name"]: c["value"] for c in f["conditions"]}, ensure_ascii=False),
          name, f["location"], f["quote"], f["quote_found"]) for f in result["facts"]])
    db.executemany("INSERT INTO terms VALUES (?, ?, ?)",
                   [(t["term"], t["explanation"], name) for t in result["terms"]])
    db.executemany("INSERT INTO relationships VALUES (?, ?, ?, ?)",
                   [(r["source"], r["relation"], r["target"], name) for r in result["relationships"]])


def build():
    """Builds the database from zero, so deleted documents disappear from it too."""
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

    # Use the same name for the same thing in all documents
    matches = load_matches([result for _, _, result in documents])
    for name, sections, result in documents:
        for fact in result["facts"]:
            old = (fact["topic"], fact["aspect"])
            fact["topic"], fact["aspect"] = matches.get(old, old)
        store(db, name, sections, result)
        print(f"STORED  {name}")
    db.commit()
    db.close()


def show():
    db = connect()
    print()
    for table in ("sections", "facts", "terms", "relationships"):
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