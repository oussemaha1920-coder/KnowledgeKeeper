# API - the connection between the website and the Python code
# The website sends a request to an address (e.g. /api/ask), and this file calls the right function.
# It only runs on your own computer. start.py starts it together with the website.
# For changing the design: "python api.py" (http://127.0.0.1:8000) and "npm run dev" in frontend.

import hashlib
import json
import secrets
import sqlite3
from datetime import date

import uvicorn
from fastapi import Cookie, Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

import accounts
import documents
import google_login
import learning
import talks
from ask import answer_question
from knowledge import is_interview
from validity import get_status, load

app = FastAPI(title="KnowledgeKeeper")
accounts.prepare()
documents.prepare()
talks.prepare()


class Question(BaseModel):
    """What the website sends. Too long questions are refused, because they would cost more."""
    question: str = Field(min_length=3, max_length=500)
    document: str = Field("", max_length=300)  # search only in this document. Empty = everywhere
    only_saved: bool = False  # True: only look for a saved answer, never ask the AI


class Guest(BaseModel):
    guest: int = Field(ge=1, le=2)


class Credential(BaseModel):
    credential: str = Field(min_length=1, max_length=5000)


class Area(BaseModel):
    area: str


class Role(BaseModel):
    role: str = Field(max_length=300)


class Answer(BaseModel):
    text: str = Field(min_length=1, max_length=talks.MAX_LENGTH)


class Score(BaseModel):
    score: float = Field(ge=0, le=1)


class Confirmation(BaseModel):
    show_name: bool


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
    interview = is_interview(fact)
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
        # The name of the expert stays here, except if the expert wants to be named
        "document": "" if interview else fact["document"],
        "expert": fact["document"].removeprefix("Interview ") if interview and fact["show_name"] else "",
        "location": "" if interview else fact["location"],
        "interview": fact["location"] if interview else "",
        "quote": fact["quote"] if fact["quote_found"] else "",  # never show a quote that is not in the document
    }


def find_versions(facts, number):
    """Finds the older and newer versions of one fact, so the website can show how it changed."""
    pairs = [(f["id"], old) for f in facts for old in f["replaces"]]
    found, size = {number}, 0
    while len(found) > size:  # repeat until nothing new is found
        size = len(found)
        for a, b in pairs:
            if a in found or b in found:
                found |= {a, b}
    return sorted((f for f in facts if f["id"] in found), key=lambda f: f["valid_from"])


def get_all_rules(facts):
    """Returns all rules and their version. The version changes when a rule changes,
    so we know when a saved answer may be old."""
    rules = [describe_rule(f) for f in facts if not f["only_confirms"]]
    return rules, hashlib.sha256(json.dumps(rules).encode()).hexdigest()[:12]


# ---------- Who is signed in? ----------

def get_user(session: str = Cookie(""), x_user: int = Header(0)):
    """Finds the signed-in person. FastAPI runs this before every function that needs a user.

    The secret cookie decides who it is. x_user is only a check: if another tab signed in as
    somebody else, the numbers are different and the website must load again."""
    user = accounts.find_user(session)
    if not user or user["id"] != x_user:
        raise HTTPException(status_code=401, detail="signed_out")
    return user


def set_cookie(request, response, name, value, days):
    # httponly: JavaScript cannot read the cookie. samesite: other websites cannot use it.
    response.set_cookie(name, value, max_age=days * 24 * 60 * 60, httponly=True, samesite="lax",
                        secure=request.url.scheme == "https")


@app.get("/api/me")
def get_me(session: str = Cookie("")):
    """Tells the website who is signed in. null means nobody."""
    return accounts.find_user(session)


@app.get("/api/login")
def prepare_login(request: Request, response: Response):
    """What the login page needs for the Google button. No client id means: only guests."""
    nonce = secrets.token_urlsafe(32)
    set_cookie(request, response, "nonce", nonce, 1)
    return {"googleClientId": google_login.CLIENT_ID, "nonce": nonce}


@app.post("/api/login/google")
def login_with_google(data: Credential, request: Request, response: Response, nonce: str = Cookie("")):
    if not google_login.CLIENT_ID:
        raise HTTPException(status_code=404, detail="google_failed")
    try:
        google_id, name = google_login.read_letter(data.credential, nonce)
    except Exception as error:  # a wrong letter, or Google cannot be reached
        raise problem("google_failed", error, 401)
    response.delete_cookie("nonce")  # every number works only once
    token = accounts.sign_in(f"google:{google_id}", 0, name)
    set_cookie(request, response, "session", token, accounts.DAYS_SIGNED_IN)
    return accounts.find_user(token)


@app.post("/api/login/guest")
def login_as_guest(data: Guest, request: Request, response: Response, visitor: str = Cookie("")):
    """Two people who try the same guest are still two different users, because of their browsers."""
    visitor = visitor or secrets.token_urlsafe(32)  # the first visit of this browser
    token = accounts.sign_in(visitor, data.guest, accounts.GUESTS[data.guest])
    set_cookie(request, response, "visitor", visitor, 365)
    set_cookie(request, response, "session", token, accounts.DAYS_SIGNED_IN)
    return accounts.find_user(token)


@app.post("/api/logout")
def logout(response: Response, session: str = Cookie("")):
    accounts.sign_out(session)
    response.delete_cookie("session")
    return {}


# ---------- Shared: the rules ----------

@app.get("/api/rules")
def get_rules(session: str = Cookie("")):
    """All rules for the page "Knowledge". This never uses the AI, so it is free."""
    if not accounts.find_user(session):
        return {"rules": []}  # not signed in: the website only learns that Python is running
    return {"rules": get_all_rules(load_all_facts())[0]}


# ---------- Private: the questions of one person ----------

@app.post("/api/ask")
def ask(data: Question, user: dict = Depends(get_user)):
    """Answers one question. A saved answer is free, a new one costs about 1 to 2 cents."""
    question = data.question.strip()
    facts = load_all_facts()
    version = get_all_rules(facts)[1]
    saved = accounts.find_answer(user["id"], question, data.document, version)
    if saved or data.only_saved:
        return saved
    if data.document and not documents.exists(data.document):
        raise HTTPException(status_code=404, detail="document_gone")
    try:
        result = answer_question(question, all_facts=facts, document=data.document)
    except Exception as error:
        raise problem("ai_failed", error, 502)

    numbers = result.pop("facts")
    used = [f for f in facts if f["id"] in numbers]
    # Documents that the AI used without a checked rule: we only know where the text is
    known = {f"{f['document']}, {f['location']}" for f in used}
    result["sources"] = [source for source in result["sources"] if source not in known]
    result["rules"] = [describe_rule(f) for f in used]
    result["changes"] = []  # one list for every rule that has more than one version
    for fact in used:
        versions = [describe_rule(f) for f in find_versions(facts, fact["id"])]
        if len(versions) > 1 and versions not in result["changes"]:
            result["changes"].append(versions)
    accounts.save_answer(user["id"], question, data.document, result, version)
    return result


@app.get("/api/questions")
def get_questions(user: dict = Depends(get_user)):
    return accounts.list_questions(user["id"])


@app.delete("/api/questions/{question_id}")
def delete_question(question_id: int, user: dict = Depends(get_user)):
    accounts.delete_question(user["id"], question_id)
    return {}


@app.delete("/api/questions")
def delete_all_questions(user: dict = Depends(get_user)):
    accounts.delete_all_questions(user["id"])
    return {}


# ---------- Shared: the documents ----------

@app.exception_handler(documents.DocumentError)
def show_document_error(request: Request, error: documents.DocumentError):
    """If a function in documents.py refuses something, the website gets the short code."""
    return JSONResponse({"detail": str(error)}, status_code=400)


@app.get("/api/documents")
def get_documents(user: dict = Depends(get_user)):
    return {"documents": documents.list_all(user["id"]), "findings": documents.list_findings(user["id"])}


@app.post("/api/documents")
async def add_document(name: str, request: Request, area: str = "unsorted", user: dict = Depends(get_user)):
    """The website sends one file. Reading and comparing it costs about 1 to 3 cents."""
    content = bytearray()
    async for piece in request.stream():
        content += piece
        if len(content) > documents.MAX_BYTES:  # stop before the whole file is in the memory
            raise documents.DocumentError("too_big")
    await run_in_threadpool(documents.add, user["id"], name, area, content)
    return {}


@app.post("/api/documents/{document_id}/read")
def read_document(document_id: int, user: dict = Depends(get_user)):
    documents.read_again(user["id"], document_id)
    return {}


@app.put("/api/documents/{document_id}")
def change_document(document_id: int, data: Area, user: dict = Depends(get_user)):
    documents.change_area(user["id"], document_id, data.area)
    return {}


@app.delete("/api/documents/{document_id}")
def delete_document(document_id: int, user: dict = Depends(get_user)):
    documents.delete(user["id"], document_id)
    return {}


# ---------- Private: the interview of one person ----------

def do(action, user, *details):
    """Runs one step of the interview and returns the new state."""
    try:
        action(user, *details)
    except talks.TalkError as error:
        raise HTTPException(status_code=409, detail=str(error))
    except Exception as error:
        raise problem("ai_failed", error, 502)
    return talks.show(user)


@app.get("/api/interview")
def get_interview(user: dict = Depends(get_user)):
    return talks.show(user)


@app.post("/api/interview/start")
def start_interview(data: Role, user: dict = Depends(get_user)):
    return do(talks.start, user, data.role.strip())


@app.post("/api/interview/tell")
def tell_own_topic(user: dict = Depends(get_user)):
    return do(talks.tell, user)


@app.post("/api/interview/answer")
def answer_interview(data: Answer, user: dict = Depends(get_user)):
    return do(talks.answer, user, data.text.strip())


@app.post("/api/interview/retry")
def retry_interview(user: dict = Depends(get_user)):
    return do(talks.try_again, user)


@app.post("/api/interview/confirm")
def confirm_interview(data: Confirmation, user: dict = Depends(get_user)):
    return do(talks.confirm, user, data.show_name)


@app.post("/api/interview/skip")
def skip_question(user: dict = Depends(get_user)):
    return do(talks.skip, user)


@app.post("/api/interview/skipped")
def ask_skipped_again(user: dict = Depends(get_user)):
    return do(talks.ask_skipped_again, user)


@app.post("/api/interview/connect")
def connect_rules(user: dict = Depends(get_user)):
    """Compares new rules from interviews with the others, if it did not work before."""
    documents.update_rules_later()
    return talks.show(user)


@app.delete("/api/interview/facts/{key}")
def delete_fact(key: str, user: dict = Depends(get_user)):
    return do(talks.delete_fact, user, key)


# ---------- Learning: the training is shared, the results are private ----------

@app.exception_handler(learning.LearningError)
def show_learning_error(request: Request, error: learning.LearningError):
    return JSONResponse({"detail": str(error)}, status_code=409)


@app.get("/api/training/{level}")
def get_training(level: str, user: dict = Depends(get_user)):
    return learning.show(user["id"], level)


@app.post("/api/training/{level}/path")
def add_rules_to_training(level: str, user: dict = Depends(get_user)):
    """The AI sorts new rules into modules: about 1 cent."""
    try:
        learning.add_new_rules()
    except learning.LearningError:
        raise
    except Exception as error:
        raise problem("ai_failed", error, 502)
    return learning.show(user["id"], level)


@app.get("/api/training/{level}/{module_id}")
def get_module(level: str, module_id: str, user: dict = Depends(get_user)):
    return learning.open_module(user["id"], level, module_id)


@app.post("/api/training/{level}/{module_id}/write")
def write_module(level: str, module_id: str, user: dict = Depends(get_user)):
    """The AI writes the slides and the quiz: about 2 to 3 cents. After that it is free for everybody."""
    try:
        learning.create_module(user["id"], level, module_id)
    except learning.LearningError:
        raise
    except Exception as error:
        raise problem("ai_failed", error, 502)
    return learning.show(user["id"], level)


@app.post("/api/training/{level}/{module_id}/result")
def save_quiz_result(level: str, module_id: str, data: Score, user: dict = Depends(get_user)):
    learning.save_result(user["id"], level, module_id, data.score)
    return learning.show(user["id"], level)


if __name__ == "__main__":
    print("The website can now ask real questions. Keep this terminal open, Ctrl+C stops it.")
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")
