# START WITH AN EMPTY TOOL
# Moves all documents, rules, interviews, trainings and accounts into a backup folder NEXT TO
# this project. Nothing is deleted, and nothing can get to GitHub by accident.

from datetime import datetime
from pathlib import Path

PROJECT = Path(__file__).parent
DATA = ["app.db", "knowledge.db", "asked_questions.json",
        "documents", "results", "interviews", "trainings", "progress"]


def main():
    found = [PROJECT / name for name in DATA if (PROJECT / name).exists()]
    if not found:
        print("The tool is already empty.")
        return
    backup = PROJECT.parent / f"{PROJECT.name} backup {datetime.now():%Y-%m-%d %H-%M-%S}"
    print("This empties the tool: " + ", ".join(path.name for path in found))
    print(f"Everything is moved to: {backup}")
    if input("Did you stop api.py, and do you want to continue? (y/n) ").strip().lower() != "y":
        print("Nothing changed.")
        return
    backup.mkdir()
    for path in found:
        try:
            path.rename(backup / path.name)
        except PermissionError:
            print(f"{path.name} is still in use. Stop api.py with Ctrl + C, close the file and start reset.py again.")
            return
    print("Done. Start api.py again and upload your first document.")


if __name__ == "__main__":
    main()
