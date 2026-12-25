# Builds the PowerPoint file. This file never uses the AI.

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR
from pptx.util import Inches, Pt

DARK = RGBColor(0x12, 0x3B, 0x3A)
ACCENT = RGBColor(0xE0, 0x9F, 0x3E)
TEXT = RGBColor(0x26, 0x32, 0x38)
GREY = RGBColor(0x6B, 0x77, 0x7D)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def add_text(slide, text, left, top, width, height, size, color=TEXT, bold=False, bullets=False,
             anchor=MSO_ANCHOR.TOP):
    """Adds a text box. text is one string or a list with one entry per line."""
    frame = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height)).text_frame
    frame.word_wrap = True
    frame.vertical_anchor = anchor
    for number, line in enumerate([text] if isinstance(text, str) else text):
        paragraph = frame.paragraphs[0] if number == 0 else frame.add_paragraph()
        run = paragraph.add_run()
        run.text = f"•  {line}" if bullets else line
        run.font.size, run.font.bold, run.font.color.rgb = Pt(size), bold, color
        paragraph.space_after = Pt(12 if bullets else 4)


def new_slide(deck, background=WHITE):
    slide = deck.slides.add_slide(deck.slide_layouts[6])  # 6 = empty layout
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = background
    return slide


def add_title(slide, title):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.7), Inches(0.65), Inches(0.12), Inches(0.9))
    bar.fill.solid()
    bar.fill.fore_color.rgb = ACCENT
    bar.line.fill.background()
    add_text(slide, title, 1.0, 0.55, 11.5, 1.1, 32, DARK, bold=True, anchor=MSO_ANCHOR.MIDDLE)


def save_powerpoint(modules, level, path):
    deck = Presentation()
    deck.slide_width, deck.slide_height = Inches(13.333), Inches(7.5)

    cover = new_slide(deck, DARK)
    add_text(cover, "Training", 1.0, 2.3, 11, 1.2, 54, WHITE, bold=True)
    add_text(cover, f"Level: {level}", 1.0, 3.5, 11, 0.6, 24, ACCENT)
    titles = [f"{number}. {module['title']}" for number, module in enumerate(modules, start=1)]
    add_text(cover, titles, 1.0, 4.3, 11, 2.5, 18, WHITE)

    for number, module in enumerate(modules, start=1):
        section = new_slide(deck, DARK)
        add_text(section, f"Module {number}", 1.0, 2.6, 11, 0.6, 24, ACCENT)
        add_text(section, module["title"], 1.0, 3.2, 11, 1.8, 44, WHITE, bold=True)

        for content in module["slides"]:
            slide = new_slide(deck)
            add_title(slide, content["title"])
            add_text(slide, content["bullets"], 1.0, 2.0, 11.3, 4.5, 24, bullets=True)
            add_text(slide, "Source: " + "; ".join(content["sources"]), 1.0, 6.75, 11.3, 0.4, 11, GREY)
            slide.notes_slide.notes_text_frame.text = content["notes"]

        for question in module["quiz"]:
            slide = new_slide(deck)
            add_title(slide, question["question"])
            answers = [f"{letter})  {answer}" for letter, answer in zip("ABCD", question["answers"])]
            for row, answer in enumerate(answers):
                add_text(slide, answer, 1.0, 2.2 + row * 1.05, 11.3, 0.9, 22)
            letter = "ABCD"[question["answers"].index(question["correct"])]
            slide.notes_slide.notes_text_frame.text = f"Answer: {letter}. {question['explanation']}"

    deck.save(path)
    return path