# STEP 5 - Adaptive learning path
# A learner works through the modules. The next module opens after a good quiz result.
# This file never uses the AI, so it is free.

import json
import random
import re
from datetime import date
from pathlib import Path

from training import LEVELS, TRAININGS, get_facts

PROGRESS = Path(__file__).parent / "progress"
PASS_SCORE = 0.75  # 3 of 4 or 4 of 5 answers must be right


def load_modules(level):
    """Returns the approved modules of a level."""
    file = TRAININGS / f"{level}.json"
    return json.loads(file.read_text(encoding="utf-8"))["modules"] if file.exists() else []


def find_outdated(modules):
    """Returns the titles of modules that teach something that is not valid any more."""
    valid = {fact["statement"] for fact in get_facts()[0].values()}
    return {m["title"] for m in modules if not set(m["statements"]) <= valid}


def progress_file(name):
    short_name = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "learner"
    return PROGRESS / f"{short_name}.json"


def load_progress(name):
    """Returns the best results, e.g. {"beginner": {"Error E12": 0.75}}"""
    file = progress_file(name)
    return json.loads(file.read_text(encoding="utf-8"))["results"] if file.exists() else {}


def save_result(name, level, title, score):
    results = load_progress(name)
    best = results.setdefault(level, {})
    best[title] = max(score, best.get(title, 0))
    PROGRESS.mkdir(exist_ok=True)
    progress_file(name).write_text(json.dumps(
        {"name": name, "date": date.today().isoformat(), "results": results},
        ensure_ascii=False, indent=2), encoding="utf-8")


def get_status(modules, best, outdated):
    """Decides for every module: passed, open, locked or outdated."""
    status = {}
    is_open = True  # the first module is always open
    for module in modules:
        title = module["title"]
        if title in outdated:
            status[title] = "outdated"  # we skip it, so it does not block the learner
        elif best.get(title, 0) >= PASS_SCORE:
            status[title] = "passed"
        else:
            status[title] = "open" if is_open else "locked"
            is_open = False
    return status


def show_slides(module):
    for slide in module["slides"]:
        print(f"\n{slide['title']}")
        for bullet in slide["bullets"]:
            print(f"  - {bullet}")
        input("  (Enter = next) ")


def ask_questions(questions):
    """Asks all questions in random order. Returns the share of right answers."""
    right = 0
    for number, question in enumerate(random.sample(questions, len(questions)), start=1):
        answers = random.sample(question["answers"], len(question["answers"]))
        letters = "ABCD"[:len(answers)]
        print(f"\nQuestion {number} of {len(questions)}: {question['question']}")
        for letter, answer in zip(letters, answers):
            print(f"  {letter}) {answer}")
        choice = ""
        while len(choice) != 1 or choice not in letters:
            choice = input(f"Your answer ({', '.join(letters)}): ").strip().upper()

        if answers[letters.index(choice)] == question["correct"]:
            right += 1
            print(f"Right! {question['explanation']}")
        else:
            print(f"Not right. The answer is: {question['correct']}\n{question['explanation']}")
            print(f"Read again: {'; '.join(question['sources'])}")
    return right / len(questions)


def main():
    name = input("Your name: ").strip() or "Learner"
    choice = input("Level: 1 = beginner, 2 = advanced, 3 = expert (Enter = 1) ").strip()
    level = list(LEVELS)[int(choice) - 1] if choice in ("1", "2", "3") else "beginner"
    modules = load_modules(level)
    if not modules:
        print(f"There is no training for {level} yet. Run training.py first.")
        return
    outdated = find_outdated(modules)

    while True:
        status = get_status(modules, load_progress(name).get(level, {}), outdated)
        print(f"\n===== Learning path of {name} ({level}) =====")
        for number, module in enumerate(modules, start=1):
            print(f"  {number}. {module['title']} - {status[module['title']]}")
        if all(s in ("passed", "outdated") for s in status.values()):
            print("\nWell done, you have passed everything!")

        choice = input("\nWhich module? (Enter = stop) ").strip()
        if not choice:
            return
        if not choice.isdigit() or not 1 <= int(choice) <= len(modules):
            continue
        module = modules[int(choice) - 1]
        if status[module["title"]] == "locked":
            print("This module is still locked. Pass the one before it first.")
            continue
        if status[module["title"]] == "outdated":
            print("The knowledge behind this module has changed. Please create it again with training.py.")
            continue

        if input("Read the slides first? (y/n) ").strip().lower() == "y":
            show_slides(module)
        score = ask_questions(module["quiz"])
        save_result(name, level, module["title"], score)
        print(f"\nResult: {score:.0%}. " + ("Passed, the next module is open!" if score >= PASS_SCORE
                                            else f"You need {PASS_SCORE:.0%}. Have a look at the slides and try again."))


if __name__ == "__main__":
    main()