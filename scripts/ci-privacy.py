"""Report only rule names and counts. Never print matching personal data."""

from collections import Counter
from pathlib import Path
import os
import re
import subprocess

RULES = {
    "home directory": rb"(?:/(?:Users|home)/|[a-z]:[\\/]+Users[\\/]+)[^/\\\s]+",
    "private IPv4": rb"(?<![\d.])(?:10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}\b",
    "private host": rb"(?:https?|ssh|wss?)://[\w.-]+\.(?:internal|local|lan|home)\b",
    "email address": rb"[\w.%+-]{1,64}@(?!(?:[\w-]+\.)*example\.(?:com|net|org)(?![\w-]|\.[\w-]))[\w.-]+\.[a-z]{2,}\b",
}
RULES = {name: re.compile(pattern, re.I) for name, pattern in RULES.items()}


def issues(path, data):
    if path.name in {".env", "id_rsa", "id_ed25519"} or path.suffix.lower() in {".key", ".p12", ".pfx"}:
        yield "sensitive file"
    content = bytes(path) + b"\n" + data
    for name, rule in RULES.items():
        if rule.search(content):
            yield name


def git(*args):
    return subprocess.check_output(("git", *args))


# A later commit can hide what an earlier one published. Check each incoming
# message and added line too. Only the address in a plain trailer is the contributor's own.
def commits(base, tip):
    span = f"{base}..{tip}" if base.strip("0") else tip
    for commit in git("rev-list", span).decode().split():
        message = git("show", "-s", "--format=%B", commit)
        yield re.sub(rb"(?im)^((?:co-authored-by|signed-off-by): [^<>\n]*)<[^<>\s/\\@]+@[^<>\s/\\@]+>\r?$", rb"\1", message)
        patch = git("show", "-m", "--format=", "--unified=0", "--no-renames", "--no-ext-diff", "--no-color", commit)
        yield b"\n".join(line[1:] for line in patch.splitlines() if line.startswith(b"+"))


def scan():
    found = Counter()
    if tip := os.environ.get("TIP"):
        for text in commits(os.environ.get("BASE", ""), tip):
            found.update(issues(Path("commit"), text))
    for path in Path(".").rglob("*"):
        if path.parts[0] == ".git":
            continue
        if path.is_symlink():
            found.update(issues(path, bytes(path.readlink())))
        elif path.is_file():
            found.update(issues(path, path.read_bytes()))
    for rule, count in sorted(found.items()):
        print(f"{rule} in {count} place(s)")
    return int(bool(found))


if __name__ == "__main__":
    raise SystemExit(scan())
