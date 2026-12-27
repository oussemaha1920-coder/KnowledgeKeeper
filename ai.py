# The only file that talks to the AI.
# If we switch to another AI later, we only change this file.

import os
from pathlib import Path

from anthropic import Anthropic
from dotenv import load_dotenv

MODEL = "claude-haiku-5-5"         # cheap and fast: reading documents
SMART_MODEL = "claude-sonnet-5-6"  # better at reasoning: comparing facts

# Dollars per 1 million tokens (input, output). Haiku: for prompts up to 100,000 tokens
PRICES = {MODEL: (0.10, 0.50), SMART_MODEL: (2.00, 10.00)}

class TooLongError(RuntimeError):
    """The AI had more to say than max_tokens allows."""


load_dotenv(Path(__file__).parent / ".env")


def ask_ai(prompt, schema=None, model=MODEL, max_tokens=16000):
    """Sends a text to the AI and returns its answer.

    With a schema, the AI must answer as JSON in exactly that shape.
    """
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise RuntimeError("No key found. Check ANTHROPIC_API_KEY in your .env file.")

    options = {}
    if schema:
        options["output_config"] = {"format": {"type": "json_schema", "schema": schema}}

    response = Anthropic().messages.create(
        model=model,
        max_tokens=max_tokens,
        messages=[{"role": "user", "content": prompt}],
        **options,
    )

    usage = response.usage
    price_in, price_out = PRICES[model]
    cost = (usage.input_tokens * price_in + usage.output_tokens * price_out) / 1_000_000
    print(f"[AI] {model}: {usage.input_tokens} tokens in, {usage.output_tokens} tokens out, ${cost:.6f}")

    if response.stop_reason == "max_tokens":
        raise TooLongError("The answer was too long and got cut off.")
    return "".join(block.text for block in response.content if block.type == "text")


# Small test: only runs when you start ai.py directly
if __name__ == "__main__":
    if input("This will send 1 small request. Continue? (y/n) ").strip().lower() == "y":
        print(ask_ai("Sag in einem kurzen Satz Hallo zu Oussema."))
    else:
        print("Nothing was sent.")
