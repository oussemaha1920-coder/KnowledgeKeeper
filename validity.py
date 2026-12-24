# STEP 3 - Check time validity
# Finds out which facts are valid on a given day, and for whom.
# This file never uses the AI. It only compares dates, so the result is always the same.

import json
from datetime import date, datetime, timedelta

from knowledge import connect


def load_facts():
    """Loads all facts and calculates on which day each one ends."""
    db = connect()
    facts = [dict(row) for row in db.execute("SELECT * FROM facts ORDER BY valid_from, id")]
    db.close()
    for fact in facts:
        fact["conditions"] = json.loads(fact["conditions"])

    for fact in facts:
        fact["ends"] = fact["valid_until"]
        if not fact["valid_from"]:
            continue
        # Newer versions: same topic, same aspect, same group, but a later start
        later = [other["valid_from"] for other in facts
                 if (other["topic"], other["aspect"], other["conditions"])
                 == (fact["topic"], fact["aspect"], fact["conditions"])
                 and other["valid_from"] > fact["valid_from"]]
        if later:
            # A fact ends one day before the next version starts
            day_before = (date.fromisoformat(min(later)) - timedelta(days=1)).isoformat()
            fact["ends"] = min(day_before, fact["ends"] or day_before)
    return facts


def get_status(fact, day):
    """day is a text like 2026-12-24. Such dates can be compared directly with < and >."""
    if fact["ends"] and fact["ends"] < day:
        return "historical"
    if not fact["valid_from"]:
        return "no date"
    if fact["valid_from"] > day:
        return "future"
    return "valid"


def find_facts(facts, day, person):
    """Returns the facts that apply on this day to this person.

    person is for example {"Target group": "Auszubildende"}.
    """
    matching = [f for f in facts
                if get_status(f, day) in ("valid", "no date")
                and all(person.get(name) == value for name, value in f["conditions"].items())]
    result = []
    for fact in matching:
        # A special rule for a group beats the general rule about the same thing
        beaten = any((o["topic"], o["aspect"]) == (fact["topic"], fact["aspect"])
                     and len(o["conditions"]) > len(fact["conditions"])
                     and get_status(o, day) == "valid" for o in matching)
        if not beaten:
            result.append(fact)
    return result


def ask_day():
    """Asks for a day until the input is correct. Enter means today."""
    while True:
        text = input("\nWhich day? (DD.MM.YYYY, Enter = today) ").strip()
        if not text:
            return date.today().isoformat()
        try:
            return datetime.strptime(text, "%d.%m.%Y").date().isoformat()
        except ValueError:
            print("Please write it like this: 15.06.2023")


def ask_person(facts):
    """Shows the groups found in the documents and lets the user pick one."""
    person = {}
    for name in sorted({name for f in facts for name in f["conditions"]}):
        values = sorted({f["conditions"][name] for f in facts if name in f["conditions"]})
        print(f"\n{name}:")
        print("  0 = none of these")
        for number, value in enumerate(values, start=1):
            print(f"  {number} = {value}")
        choice = input("Your choice: ").strip()
        if choice.isdigit() and 1 <= int(choice) <= len(values):
            person[name] = values[int(choice) - 1]
    return person


if __name__ == "__main__":
    facts = load_facts()
    today = date.today().isoformat()

    print(f"ALL FACTS (today is {today})")
    for f in sorted(facts, key=lambda f: (f["topic"], f["aspect"], f["valid_from"])):
        group = ", ".join(f["conditions"].values()) or "everyone"
        print(f"\n  [{get_status(f, today)}] {f['topic']} > {f['aspect']} ({group})")
        print(f"    {f['statement']}")
        print(f"    {f['valid_from'] or '?'} to {f['ends'] or 'open'}")

    day = ask_day()
    person = ask_person(facts)
    print(f"\nWHAT APPLIES ON {day} FOR {', '.join(person.values()) or 'everyone'}:")
    found = find_facts(facts, day, person)
    for f in found:
        warning = ""
        if not f["valid_from"]:
            warning = "   (!) start date unknown, please check"
        elif f["date_source"] == "document":
            warning = "   (date taken from the document as a whole)"
        print(f"  - {f['statement']}{warning}")
        print(f"    Source: {f['document']}, {f['location']}")
    if not found:
        print("  Nothing found.")