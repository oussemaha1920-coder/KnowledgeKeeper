# KnowledgeKeeper

**How do you keep the knowledge of an experienced colleague before they leave?**

When someone retires or changes jobs, the company loses more than a person. It also loses years of experience: how to handle special cases, what to watch out for, and why things are done in a certain way.

Some of this knowledge is written down, but it is scattered across manuals, presentations, PDFs and emails. The rest was never written down at all. It exists only in the expert's head.

KnowledgeKeeper does more than collect it. It turns it into something that colleagues can use right away:

1. **Read:** the AI goes through the documents, finds topics, terms and rules, and builds a first knowledge base. It only sees files that somebody uploads on purpose.
2. **Ask:** it notices what is missing, unclear or contradictory, and interviews the expert about exactly that.
3. **Use:** everybody can ask questions and get answers with sources, and new colleagues learn with slides and quizzes.

![Start page](docs/start.png)

## What it does

### 1. It interviews the expert

In the example, a bank's expert for home loans retires soon. Her notes say: *"Self-employed customers have no payslips. With them we do it like always."* Nobody else knows what "like always" means, so the AI asks her. It then shows what it understood. **Nothing is saved until the expert says yes.**

<img src="docs/confirm.png" alt="The expert confirms what the AI understood" width="420">

Experts can also start a topic themselves, for things that no document mentions.

### 2. It knows what is valid today

Rules change, and old documents stay around. KnowledgeKeeper connects old and new versions, answers with the one that is valid today, names the source and warns about contradictions. Here, customers of the bank needed 20 percent of their own money until 2022, and need 15 percent today.

![Answer with its source and a time bar](docs/answer.png)

### 3. It turns the knowledge into training

Slides and quizzes at three levels, built only from valid rules. If a rule changes, its new version goes into the same module.

![A training slide](docs/learning.png)

## How it works

```mermaid
flowchart LR
    A[Documents<br/>PDF, Word, PowerPoint,<br/>email, text] --> B[AI reads<br/>the rules]
    B --> C[AI finds links<br/>between old and new]
    C --> D[Python calculates<br/>what is valid when]
    D --> E[(Knowledge<br/>base)]
    E --> F[AI interviews<br/>the expert]
    F -->|expert confirms| C
    E --> G[Answers<br/>with sources]
    E --> H[Training<br/>and quiz]
    G -->|nobody could answer| F
```

| Part | Technology |
|---|---|
| Website | React, Vite, plain CSS, German and English |
| Server | Python, FastAPI |
| Data | SQLite |
| AI | Claude API: a small model reads, a larger one compares, interviews and answers |
| Search | TF-IDF with scikit-learn, on your own computer |
| Sign-in | Google or guest |

## Decisions I would defend

- **The AI finds connections, normal code calculates dates.** Whether a rule is valid today must not depend on how a model feels that day.
- **Every quote is checked.** If a quote is not really in the document, it is never shown.
- **You pay only for new things.** Results are saved, and a new document is only compared with similar rules. Reading a document costs about 1 to 3 cents, a new question 1 to 2 cents.
- **Interviews are private.** The conversation is deleted after each question. Only confirmed sentences stay, and the expert's name is shown only if they want that.
- **No long lists.** My first version showed every rule with filters. While testing I felt lost in it, so now there is one search field, and topics only if you ask for them.

## Try it

You need Python 3.13 or newer, Node.js and an [Anthropic API key](https://platform.claude.com/).

```
git clone https://github.com/oussemaha1920-coder/KnowledgeKeeper.git
cd KnowledgeKeeper
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Copy `.env.example`, name the copy `.env` and add your key. Then double-click `KnowledgeKeeper.bat`. The first start takes a little longer because it builds the website.

On Mac or Linux, use `.venv/bin/python` instead, and start with `.venv/bin/python start.py`.

The folder `example_documents` has four files of an invented bank. Upload them and ask: *How much own money does a customer need for a home loan?*

## Limits

- It is a prototype and runs on your own computer. An online demo is the next step.
- Documents are sent to the Claude API, so please use no confidential files.
- Scanned PDFs without text cannot be read yet.
- The search compares spelling, not meaning. For a large company I would add embeddings.
- I tested it by hand and with scripts, but the project has no automated tests yet.

## How I built it

The topic is inspired by a hackathon challenge about knowledge transfer. This is my own independent version, and it uses no material from the challenge.

This is a personal project by Mohamed Oussema Hammami, student of Computer Engineering (Technische Informatik) at TU Berlin. I built it with Claude as my coding assistant. I decided what the tool should do and how it should feel, and I tested every step with invented documents. Several parts changed because of that, for example the simple search, private document lists and experts who tell their own topic.

The bank, its rules and all people in the examples are invented.
