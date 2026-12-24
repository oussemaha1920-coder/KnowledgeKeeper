# The only file that talks to the AI.
# If we switch to another AI later, we only change this file.

import os
from pathlib import Path

from anthropic import Anthropic
from dotenv import load_dotenv

MODEL = "claude-haiku-5-5"  # the cheapest Claude model

# Price in dollars per 1 million tokens (prompts up to 100,000 tokens)
PRICE_INPUT = 0.10
PRICE_OUTPUT = 0.50

load_dotenv(Path(__file__).parent / ".env")


def ask_ai(prompt, schema=None, max_tokens=16000):
    """Sends a text to the AI and returns its answer.

    With a schema, the AI must answer as JSON in exactly that shape.
    """
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise RuntimeError("No key found. Check ANTHROPIC_API_KEY in your .env file.")

    options = {}
    if schema:
        options["output_config"] = {"format": {"type": "json_schema", "schema": schema}}

    response = Anthropic().messages.create(
        model=MODEL,
        max_tokens=max_tokens,
        messages=[{"role": "user", "content": prompt}],
        **options,
    )

    usage = response.usage
    cost = (usage.input_tokens * PRICE_INPUT + usage.output_tokens * PRICE_OUTPUT) / 1_000_000
    print(f"[AI] {usage.input_tokens} tokens in, {usage.output_tokens} tokens out, ${cost:.6f}")

    if response.stop_reason == "max_tokens":
        raise RuntimeError("The answer was too long and got cut off.")
    return "".join(block.text for block in response.content if block.type == "text")


# Small test: only runs when you start ai.py directly
if __name__ == "__main__":
    if input("This will send 1 small request. Continue? (y/n) ").strip().lower() == "y":
        print(ask_ai("Sag in einem kurzen Satz Hallo zu Oussema."))
    else:
        print("Nothing was sent.")