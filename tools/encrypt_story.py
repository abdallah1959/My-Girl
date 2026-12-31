#!/usr/bin/env python3
"""Encrypt a local UTF-8 story JSON file for the static My Girl site."""
from __future__ import annotations

import argparse
import base64
import getpass
import hashlib
import json
import secrets
import sys
from pathlib import Path

try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError as exc:  # pragma: no cover - help text for local use
    raise SystemExit("Install the dependency first: python -m pip install cryptography") from exc

ITERATIONS = 250_000
AAD = b"my-girl-2027-story-v1"


def b64(value: bytes) -> str:
    return base64.b64encode(value).decode("ascii")


def derive(password: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS, dklen=32)


def encrypt(plain: bytes, password: str, salt: bytes) -> dict[str, str]:
    nonce = secrets.token_bytes(12)
    cipher = AESGCM(derive(password, salt)).encrypt(nonce, plain, AAD)
    return {"iv": b64(nonce), "ciphertext": b64(cipher)}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Local UTF-8 JSON file with the story content")
    parser.add_argument("output", type=Path, help="Destination encrypted JSON file")
    args = parser.parse_args()

    if not args.input.is_file():
        parser.error(f"Input file not found: {args.input}")
    try:
        plain = args.input.read_bytes()
        json.loads(plain.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        parser.error(f"Input must be valid UTF-8 JSON: {exc}")

    pin = getpass.getpass("Four-digit PIN: ").strip()
    if len(pin) != 4 or not pin.isdigit():
        parser.error("The PIN must contain exactly four digits.")
    private_word = getpass.getpass("Private word: ").strip()
    if not private_word:
        parser.error("The private word cannot be empty.")

    salt = secrets.token_bytes(16)
    payload = {
        "version": 1,
        "kdf": "PBKDF2-SHA-256",
        "iterations": ITERATIONS,
        "salt": b64(salt),
        "aad": AAD.decode("ascii"),
        "keys": {
            "pin": encrypt(plain, pin, salt),
            "word": encrypt(plain, private_word, salt),
        },
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Encrypted story written to: {args.output}")
    print("Keep the source JSON private; publish only the encrypted output.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
