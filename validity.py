# STEP 3.2 - Check time validity
# Finds out which facts are valid on a given day, and for whom.
# This file never uses the AI. It only compares dates, so the result is always the same.

from datetime import date, datetime, timedelta

from knowledge import is_everyone, is_interview
from linker import find_new, load_facts, load_links


def load():
    """Loads all facts and calculates on which day each one ends.

    A fact only counts after linker.py compared it with the others. Before that,
    we do not know if it replaces an old rule."""
    facts = load_facts()
    new = {f["id"] for f in find_new(facts)}
    facts = [f for f in facts if f["id"] not in new]
    links, groups = load_links(facts)
    by_id = {f["id"]: f for f in facts}

    for fact in facts:
        fact["conditions"] = {name: groups.get(value, value)
                              for name, value in fact["conditions"].items()
                              if not is_everyone(groups.get(value, value))}
        fact["ends"] = fact["valid_until"]
        fact["pauses"], fact["exception_to"], fact["contradicts"] = [], set(), set()
        fact["only_confirms"], fact["outdated"] = False, []
        fact["replaces"] = set()  # the older versions of this fact
        fact["corrected_on"] = ""  # day of the interview in which an expert corrected this fact

    for a, kind, b in links:
        new, old = by_id[a], by_id[b]
        if kind == "replaces":
            new["replaces"].add(b)
        if kind == "replaces" and new["valid_until"]:
            # A temporary fact only pauses the old one
            old["pauses"].append((new["valid_from"], new["valid_until"]))
        elif kind == "replaces":
            # A permanent fact ends the old one, one day before it starts
            day_before = (date.fromisoformat(new["valid_from"]) - timedelta(days=1)).isoformat()
            old["ends"] = min(day_before, old["ends"] or day_before)
            if new["date_source"] == "interview":
                old["corrected_on"] = new["valid_from"]
            if not is_interview(old) and (not old["valid_from"] or is_interview(new)):
                # This document still contains the old version and should be corrected
                new["outdated"].append(old)
        elif kind == "exception":
            new["exception_to"].add(b)
        elif kind == "confirms":
            new["only_confirms"] = True
            # Do not lose the reason of the fact that we hide
            old["reason"] = old["reason"] or new["reason"]
        elif kind == "contradicts":
            new["contradicts"].add(b)
            old["contradicts"].add(a)

    # If a rule gets a new version, the exceptions stay connected to it
    changed = True
    while changed:
        changed = False
        for a, kind, b in links:
            if kind != "replaces":
                continue
            for fact in facts:
                if b in fact["exception_to"] and a not in fact["exception_to"] and fact["id"] != a:
                    fact["exception_to"].add(a)
                    changed = True
            missing = by_id[b]["exception_to"] - by_id[a]["exception_to"] - {a}
            if missing:
                by_id[a]["exception_to"] |= missing
                changed = True
    return facts


def get_status(fact, day):
    """day is a text like 2026-12-24. Such dates can be compared directly with < and >."""
    if fact["ends"] and fact["ends"] < day:
        return "historical"
    if any(start <= day <= end for start, end in fact["pauses"]):
        return "paused"
    if not fact["valid_from"]:
        return "no date"
    if fact["valid_from"] > day:
        return "future"
    return "valid"


def find_facts(facts, day, groups):
    """Returns the facts that apply on this day. groups is a list like ["trainees"].

    Without a group you see everything, also the special rules for groups.
    """
    active = [f for f in facts if get_status(f, day) in ("valid", "no date")
              and f["decided"] and not f["only_confirms"]]
    if not groups:
        return active
    active = [f for f in active if all(value in groups for value in f["conditions"].values())]
    # A special rule for my group beats the general rule
    beaten = {number for f in active if f["conditions"] and get_status(f, day) == "valid"
              for number in f["exception_to"]}
    return [f for f in active if f["id"] not in beaten]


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


def ask_groups(facts):
    """Shows the groups found in the documents. The user can pick several."""
    values = sorted({value for f in facts for value in f["conditions"].values()})
    if not values:
        return []
    print("\nWho is asking?")
    for number, value in enumerate(values, start=1):
        print(f"  {number} = {value}")
    choice = input("Your choice (e.g. 1 or 1,3 / Enter = show everything): ")
    numbers = [int(n) for n in choice.replace(",", " ").split() if n.isdigit()]
    return [values[n - 1] for n in numbers if 1 <= n <= len(values)]


if __name__ == "__main__":
    if find_new(load_facts()):
        print("There are new facts that nobody compared yet. Run linker.py first to see them.")
    facts = load()
    statements = {f["id"]: f["statement"] for f in facts}
    day = ask_day()
    groups = ask_groups(facts)

    print(f"\nWHAT APPLIES ON {day} FOR: {', '.join(groups) or 'everyone and all groups'}")
    topic = None
    found = sorted(find_facts(facts, day, groups), key=lambda f: (f["topic"], f["aspect"]))
    shown = {f["id"] for f in found}
    for f in found:
        if f["topic"] != topic:
            topic = f["topic"]
            print(f"\n{topic}")
        group = f" [only: {', '.join(f['conditions'].values())}]" if f["conditions"] else ""
        print(f"  - {f['statement']}{group}")
        if f["reason"]:
            print(f"    why: {f['reason']}")
        note = {"document": " (date of the whole document)",
                "interview": " (day of the interview)"}.get(f["date_source"], "")
        until = f" until {f['ends']}" if f["ends"] else ""
        print(f"    since {f['valid_from'] or 'UNKNOWN'}{note}{until} | {f['document']}, {f['location']}")
        for other in f["contradicts"] & shown:
            print(f"    (!) CONTRADICTION, ask an expert: {statements[other]}")
        for old in f["outdated"]:
            print(f"    (!) Outdated, please update {old['document']}: {old['statement']}")
    if not found:
        print("  Nothing found.")

    open_points = [f for f in facts if not f["decided"] and get_status(f, day) in ("valid", "no date")]
    if open_points:
        print("\nNOT DECIDED YET (these are not rules)")
        for f in open_points:
            print(f"  - {f['statement']}\n    {f['document']}, {f['location']}")
