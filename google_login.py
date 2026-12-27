# GOOGLE LOGIN
# Google shows its own window and checks the password. We never see it.
# Then Google gives the browser a signed letter: "this is person 1234, for the website X".
# This file checks that the letter is real and really meant for us.

import os
import secrets

from google.auth.transport import requests
from google.oauth2 import id_token

import ai  # reads the .env file

# Not a secret: every visitor of the website can see it. Without it, only guests can sign in.
CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
SENDERS = ("accounts.google.com", "https://accounts.google.com")


def read_letter(credential, nonce):
    """Returns (id, name) of the person. Raises ValueError if something is wrong with the letter.

    nonce: a random number that we gave to this browser before. It must be in the letter,
    so nobody can use a stolen old letter again."""
    # Checks the signature of Google, the date, and that the letter was written for our CLIENT_ID
    letter = id_token.verify_oauth2_token(credential, requests.Request(), CLIENT_ID, clock_skew_in_seconds=10)
    if letter["iss"] not in SENDERS:
        raise ValueError("This letter is not from Google.")
    if not nonce or not secrets.compare_digest(letter.get("nonce", ""), nonce):
        raise ValueError("This letter was not made for this visit.")
    # "sub" is the only thing that never changes. We do not save the email address.
    return letter["sub"], letter.get("name") or "Google user"
