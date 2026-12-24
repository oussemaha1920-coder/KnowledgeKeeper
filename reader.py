# STEP 1.1 - Read documents
# Reads every file in the "documents" folder and extracts its text.
# Supports: PDF, PowerPoint, Word, emails and text files.

from email import policy
from email.parser import BytesParser
from pathlib import Path

from docx import Document
from docx.table import Table
from pptx import Presentation
from pypdf import PdfReader

FOLDER = Path(__file__).parent / "documents"


# Every function returns a list: [(location, text), ...]
# We need the location (e.g. "Page 3") later to show the source.

def read_pdf(path):
    pages = PdfReader(path).pages
    return [(f"Page {number}", page.extract_text()) for number, page in enumerate(pages, start=1)]


def read_powerpoint(path):
    result = []
    for number, slide in enumerate(Presentation(path).slides, start=1):
        texts = [shape.text_frame.text for shape in slide.shapes if shape.has_text_frame]
        for shape in slide.shapes:
            if shape.has_table:
                texts += [" | ".join(cell.text for cell in row.cells) for row in shape.table.rows]
        if slide.has_notes_slide:
            texts.append(slide.notes_slide.notes_text_frame.text)
        result.append((f"Slide {number}", "\n".join(texts)))
    return result


def read_word(path):
    texts = []
    # Goes through text and tables in the same order as in the document
    for item in Document(path).iter_inner_content():
        if isinstance(item, Table):
            texts += [" | ".join(cell.text for cell in row.cells) for row in item.rows]
        else:
            texts.append(item.text)
    return [("Document", "\n".join(texts))]


def read_email(path):
    with open(path, "rb") as file:
        mail = BytesParser(policy=policy.default).parse(file)
    body = mail.get_body(preferencelist=("plain", "html"))
    text = body.get_content() if body else ""
    header = f"From: {mail['from']}\nDate: {mail['date']}\nSubject: {mail['subject']}\n"
    return [("Email", header + text)]


def read_text(path):
    return [("Text", path.read_text(encoding="utf-8", errors="replace"))]


# Which file type belongs to which function?
READERS = {
    ".pdf": read_pdf,
    ".pptx": read_powerpoint,
    ".docx": read_word,
    ".eml": read_email,
    ".txt": read_text,
    ".md": read_text,
}


def read_file(path):
    """Picks the right function and drops empty sections."""
    reader = READERS.get(path.suffix.lower())
    if reader is None:
        raise ValueError(f"file type {path.suffix} is not supported")
    sections = [(location, text.strip()) for location, text in reader(path) if text.strip()]
    if not sections:
        raise ValueError("no text found (maybe a scan?)")
    return sections


# This part only runs when you start reader.py directly
if __name__ == "__main__":
    FOLDER.mkdir(exist_ok=True)
    files = [p for p in sorted(FOLDER.rglob("*")) if p.is_file()]
    if not files:
        print("The 'documents' folder is empty. Put some files in it.")

    for path in files:
        try:
            sections = read_file(path)
            characters = sum(len(text) for _, text in sections)
            print(f"OK     {path.name}: {len(sections)} sections, {characters} characters")
            print(f"       Start: {sections[0][1][:80]!r}")
        except Exception as error:
            print(f"ERROR  {path.name}: {error}")