# FIND SIMILAR TEXTS
# Finds texts that are about the same thing. This runs on your own computer and is free.
# With it we send only the texts that matter to the AI, which keeps the price low.

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def compare_texts(questions, texts):
    """Returns a table of numbers: one row per question, one column per text. 1 = the same, 0 = nothing in common."""
    # Groups of letters instead of whole words, so that similar words also match
    vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))
    matrix = vectorizer.fit_transform(texts)
    return cosine_similarity(vectorizer.transform(questions), matrix)


def best_matches(question, items, texts, limit):
    """Sorts the items by similarity to the question and keeps the best ones."""
    if len(items) <= limit:
        return items
    scores = compare_texts([question], texts)[0]
    order = sorted(range(len(items)), key=lambda n: scores[n], reverse=True)
    return [items[n] for n in order[:limit]]
