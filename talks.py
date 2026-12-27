# INTERVIEW ON THE WEBSITE
# interview.py knows how to talk to an expert: it plans the questions and understands the answers.
# This file remembers where each person is, so they can close the browser and continue tomorrow.
#
# The conversation is private. As soon as a question is finished, it is deleted.
# Only the sentences that the expert confirmed stay, in the folder "interviews".

import hashlib
import json
import re
import threading
from contextlib import contextmanager
from datetime import date

import accounts
import documents
import interview
import knowledge
from validity import get_status, load

MAX_LENGTH = 4_000  # characters of one answer

# The expert can also tell something that the AI did not ask about. For the AI, it looks like a question.
OWN_QUESTION = "What should your colleagues know? Tell it like you would tell it to a new colleague."

TABLE = """
CREATE TABLE IF NOT EXISTS interviews (
    user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    talk TEXT NOT NULL  -- the plan, the current question and its conversation, as JSON
);
"""

busy = {}  # user id -> "preparing" or "thinking", while the AI works for this person
lock = threading.Lock()


class TalkError(Exception):
    """Something does not fit, e.g. two answers at the same time. The website gets the short code."""


def prepare():
    with accounts.connect() as db:
        db.executescript(TABLE)


# ---------- Remember the talk ----------

def load_talk(user):
    with accounts.connect() as db:
        row = db.execute("SELECT talk FROM interviews WHERE user_id = ?", (user["id"],)).fetchone()
    return json.loads(row["talk"]) if row else None


def save_talk(user, talk):
    with accounts.connect() as db:
        db.execute("INSERT OR REPLACE INTO interviews VALUES (?, ?)",
                   (user["id"], json.dumps(talk, ensure_ascii=False)))


def get_current(talk):
    """The topic that the expert started, or the first question that is still open, or None."""
    if talk.get("own"):
        return talk["own"]
    return next((question for question in talk["plan"] if question["state"] == "open"), None)


def go_on(talk):
    """Forgets the conversation and starts the next question."""
    question = get_current(talk)
    talk["dialog"] = [["Interviewer", question["question"]]] if question else []
    talk["facts"], talk["follow_ups"] = [], 0


def get_phase(talk):
    if not talk:
        return "start"
    if not get_current(talk):
        return "finished" if talk["plan"] or talk.get("planned") else "start"
    if talk["facts"]:
        return "checking"
    # The last word is from the expert, but there is no reaction: something went wrong
    return "retry" if talk["dialog"][-1][0] == "Expert" else "answering"


# ---------- What the expert already confirmed ----------

def get_file(user):
    name = re.sub(r"[^a-z0-9]+", "-", accounts.GUESTS[user["guest"]].lower())
    return knowledge.INTERVIEWS / f"{date.today().isoformat()}_{name}_{user['id']}.json"


def load_my_files(user):
    """Returns {file: content} for all interviews of this person on the website."""
    files = {file: json.loads(file.read_text(encoding="utf-8")) for file in sorted(knowledge.INTERVIEWS.glob("*.json"))}
    return {file: content for file, content in files.items() if content.get("user_id") == user["id"]}


def write(file, content):
    file.write_text(json.dumps(content, ensure_ascii=False, indent=2), encoding="utf-8")


def make_key(fact):
    return hashlib.sha256(f"{fact['statement']}|{fact['quote']}".encode()).hexdigest()[:16]


def save_answer(user, question, facts):
    """Saves what the expert confirmed. No facts means: the expert does not know it."""
    with documents.changing:
        knowledge.INTERVIEWS.mkdir(exist_ok=True)
        file = get_file(user)
        content = load_my_files(user).get(file) or {
            "expert": accounts.GUESTS[user["guest"]], "user_id": user["id"],
            "date": date.today().isoformat(), "answers": []}
        content["answers"].append({"question": "" if question.get("own") else question["question"], "gaps": question["gaps"], "facts": facts})
        write(file, content)


def delete_fact(user, key):
    """The expert takes one sentence back. Then the question is open again for everybody."""
    with documents.changing:
        for file, content in load_my_files(user).items():
            for answer in content["answers"]:
                left = [f for f in answer["facts"] if make_key(f) != key]
                if len(left) < len(answer["facts"]):
                    answer["facts"] = left
                    answer["empty"] = not left
            content["answers"] = [a for a in content["answers"] if not a.pop("empty", False)]
            write(file, content)
        knowledge.build()


# ---------- What the website shows ----------

GAP_KINDS = {"Contradiction: ": "contradiction", "Not decided yet: ": "undecided",
             "Open question: ": "document", "An employee asked, and nobody could answer: ": "asked"}


def describe_gap(gap):
    """Why does the AI ask this? The website shows the kind in its own language."""
    for start, kind in GAP_KINDS.items():
        if gap.startswith(start):
            return {"kind": kind, "text": gap.removeprefix(start)}


def describe_fact(fact):
    return {"key": make_key(fact), "text": fact["statement"], "reason": fact["reason"], "quote": fact["quote"],
            "quoteFound": fact["quote_found"], "decided": fact["decided"],
            "from": fact["valid_from"] if fact["date_source"] == "fact" else "", "until": fact["valid_until"],
            "replaces": [old["statement"] for old in fact["replaces"]],
            "showName": fact.get("show_name", False)}


def show(user):
    talk = load_talk(user)
    phase = busy.get(user["id"]) or get_phase(talk)
    question = get_current(talk) if talk else None
    own = bool(question and question.get("own"))
    plan = talk["plan"] if talk else []
    return {
        "phase": phase,
        "role": talk["role"] if talk else "",
        "gaps": len(interview.find_gaps(load(), accounts.GUESTS[user["guest"]])) if phase in ("start", "finished") else 0,
        "own": own,  # did the expert start this topic?
        "number": plan.index(question) + 1 if question and not own else len(plan),
        "total": len(plan),
        "lastState": talk.get("last", "") if talk else "",  # what happened to the question before this one
        "skipped": sum(q["state"] == "skipped" for q in plan),
        "left": sum(q["state"] == "open" for q in plan),
        "question": question and {"importance": question["importance"],
                                  "why": [describe_gap(gap) for gap in question["gaps"]]},
        "messages": [{"from": who, "text": text} for who, text in talk["dialog"]] if talk else [],
        "facts": [describe_fact(f) for f in talk["facts"]] if talk else [],
        "rules": documents.get_interview_state(),
        "saved": [describe_fact(f) for content in load_my_files(user).values()
                  for answer in content["answers"] for f in answer["facts"]],
    }


# ---------- What the expert can do ----------

def get_facts():
    today = date.today().isoformat()
    return [f for f in load() if get_status(f, today) != "historical"]


@contextmanager
def working(user, kind):
    """Only one action at a time for each person, also if they click twice or use two tabs."""
    with lock:
        if user["id"] in busy:
            raise TalkError("busy")
        busy[user["id"]] = kind
    try:
        yield
    finally:
        busy.pop(user["id"])


def load_in_phase(user, *phases):
    """Loads the talk and checks that the action fits, e.g. nobody can confirm before there is something."""
    talk = load_talk(user)
    if get_phase(talk) not in phases:
        raise TalkError("wrong_step")
    return talk


def finish(user, talk, state, facts=None):
    """Ends a question. Without facts (None) it stays open, with an empty list the expert does not know it."""
    question = get_current(talk)
    own = question.get("own")
    if facts or (facts is not None and not own):
        save_answer(user, question, facts)
    if own:
        talk["own"] = None
        talk["last"] = "nothing" if state == "unknown" else state
        talk.update(talk.pop("paused"))  # back to the question from before
    else:
        question["state"] = talk["last"] = state
        go_on(talk)
    save_talk(user, talk)


def start(user, role):
    """The AI plans the questions: about 3 to 5 cents."""
    with working(user, "preparing"):
        load_in_phase(user, "start", "finished")
        expert, facts = accounts.GUESTS[user["guest"]], get_facts()
        plan = interview.make_plan(facts, interview.find_gaps(facts, expert), expert)
        plan += interview.make_open_questions(facts, expert, role)
        plan.sort(key=lambda question: interview.LEVELS.index(question["importance"]))
        talk = {"role": role, "planned": True, "plan": [{**question, "state": "open"} for question in plan]}
        go_on(talk)
        save_talk(user, talk)


def tell(user):
    """The expert wants to tell something that nobody asked. This step is free."""
    with working(user, "thinking"):
        talk = load_in_phase(user, "start", "answering", "finished")
        if not talk:
            talk = {"role": "", "planned": False, "plan": []}
            go_on(talk)
        if talk.get("own"):
            raise TalkError("wrong_step")
        # The question that was open waits until the expert is finished
        talk["paused"] = {key: talk[key] for key in ("dialog", "facts", "follow_ups")}
        talk["own"] = {"question": OWN_QUESTION, "importance": "high", "gaps": [], "own": True}
        go_on(talk)
        save_talk(user, talk)


def answer(user, text):
    """The expert answers or corrects something: about 1 to 2 cents."""
    with working(user, "thinking"):
        talk = load_in_phase(user, "answering", "checking")
        if talk["facts"]:  # a correction of what the AI understood
            talk["dialog"].append(["Check", "Is this correct? " + " ".join(f["statement"] for f in talk["facts"])])
            talk["facts"] = []
        talk["dialog"].append(["Expert", text])
        save_talk(user, talk)  # before we ask the AI, so the answer is never lost
        think(user, talk)


def try_again(user):
    """The AI did not react to the last answer, e.g. because the internet was gone."""
    with working(user, "thinking"):
        think(user, load_in_phase(user, "retry"))


def think(user, talk):
    """The AI reads the answer. It asks once more, or it shows what it understood."""
    # For the AI, a check is a normal question of the interviewer
    dialog = [("Interviewer" if who == "Check" else who, text) for who, text in talk["dialog"]]
    follow_up, safety, facts = interview.understand(dialog, get_facts(), accounts.GUESTS[user["guest"]])

    corrected = any(who == "Check" for who, _ in talk["dialog"])
    answers = sum(who == "Expert" for who, _ in dialog)
    may_ask = answers < interview.MAX_ANSWERS and (safety or talk["follow_ups"] < interview.MAX_FOLLOW_UPS)
    if follow_up and may_ask and not corrected:
        if not safety:
            talk["follow_ups"] += 1
        talk["dialog"].append(["Interviewer", follow_up])
        save_talk(user, talk)
    elif facts:
        talk["facts"] = facts
        save_talk(user, talk)
    else:  # the expert does not know it. The next interview asks somebody else
        finish(user, talk, "unknown", [])


def confirm(user, show_name):
    """The expert says: yes, this is right. From now on, everybody can find it."""
    with working(user, "thinking"):
        talk = load_in_phase(user, "checking")
        finish(user, talk, "done", [{**fact, "show_name": show_name} for fact in talk["facts"]])
    documents.update_rules_later()


def skip(user):
    """Not now, or do not save it. The question stays open."""
    with working(user, "thinking"):
        finish(user, load_in_phase(user, "answering", "checking", "retry"), "skipped")


def ask_skipped_again(user):
    with working(user, "thinking"):
        talk = load_in_phase(user, "finished")
        for question in talk["plan"]:
            if question["state"] == "skipped":
                question["state"] = "open"
        go_on(talk)
        save_talk(user, talk)
