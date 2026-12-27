# API - the connection between the website and the Python code
# The website sends a request to an address (e.g. /api/ask), and this file calls the right function.
# It only runs on your own computer: http://127.0.0.1:8000

import hashlib
import json
import sqlite3
from datetime import date

import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from ask import answer_question
from linker import load_facts, load_links
from validity import get_status, load

app = FastAPI(title="KnowledgeKeeper")


class Question(BaseModel):
    """What the website sends. Too long questions are refused, because they would cost more."""
    question: str = Field(min_length=3, max_length=500)


def problem(code, error, status):
    """The website gets a short code. The details stay in this terminal."""
    print(f"PROBLEM ({code}): {error}")
    return HTTPException(status_code=status, detail=code)


def load_all_facts():
    try:
        return load()
    except (FileNotFoundError, sqlite3.OperationalError) as error:
        # The knowledge base does not exist yet, or linker.py must run again
        raise problem("not_ready", error, 503)


def describe_rule(fact):
    """Turns one fact into the form that the website needs."""
    status = get_status(fact, date.today().isoformat())
    if not fact["decided"]:
        status = "open"
    elif status == "no date":
        status = "valid"  # it applies, only the start is unknown
    return {
        "id": fact["id"],
        "topic": fact["topic"],
        "text": fact["statement"],
        "reason": fact["reason"],
        "status": status,
        "from": fact["valid_from"],
        "until": fact["ends"],
        "pauses": fact["pauses"],
        # The day of an interview is not the day on which the rule really started
        "confirmed": fact["date_source"] == "interview",
        "corrected": fact["corrected_on"],
        "onlyFor": list(fact["conditions"].values()),
        "document": fact["document"],
        "location": fact["location"],
        "quote": fact["quote"] if fact["quote_found"] else "",  # never show a quote that is not in the document
    }


def find_versions(facts, number):
    """Finds the older and newer versions of one fact, so the website can show how it changed."""
    links, _ = load_links(load_facts())
    pairs = [(a, b) for a, kind, b in links if kind == "replaces"]
    found, size = {number}, 0
    while len(found) > size:  # repeat until nothing new is found
        size = len(found)
        for a, b in pairs:
            if a in found or b in found:
                found |= {a, b}
    return sorted((f for f in facts if f["id"] in found), key=lambda f: f["valid_from"])


@app.get("/api/rules")
def get_rules():
    """All rules for the page "Knowledge". This never uses the AI, so it is free."""
    rules = [describe_rule(f) for f in load_all_facts() if not f["only_confirms"]]
    # The version changes when a rule changes. Then the website knows that saved answers may be old.
    version = hashlib.sha256(json.dumps(rules).encode()).hexdigest()[:12]
    return {"version": version, "rules": rules}


@app.post("/api/ask")
def ask(data: Question):
    """Answers one question with the AI: about 1 to 2 cents."""
    facts = load_all_facts()
    try:
        result = answer_question(data.question.strip())
    except Exception as error:
        raise problem("ai_failed", error, 502)

    used = result.pop("facts")
    result["rules"] = [describe_rule(f) for f in facts if f["id"] in used]
    result["changes"] = []  # one list for every rule that has more than one version
    for number in used:
        versions = [describe_rule(f) for f in find_versions(facts, number)]
        if len(versions) > 1 and versions not in result["changes"]:
            result["changes"].append(versions)
    return result


if __name__ == "__main__":
    print("The website can now ask real questions. Keep this terminal open, Ctrl+C stops it.")
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")
