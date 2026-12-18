#!/usr/bin/env python3
"""scripts/check-milestone-deps.py

Parses references/milestones.md and validates that every declared dependency
for the requested milestone is marked complete in SKILL.md metadata.

Usage:
    python scripts/check-milestone-deps.py --current 6b
    python scripts/check-milestone-deps.py --current 8c --skill-path ./intrepid-project

Exit codes:
    0 — all dependencies satisfied (or milestone has none)
    1 — a dependency is missing or still open
    2 — parse error or bad argument
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

MILESTONES_TABLE_RE = re.compile(
    r"^\|\s*(\d+[a-z]?)\s*\|\s*([^|]+?)\s*\|\s*[^|]*\|\s*([^|]+?)\s*\|",
    re.MULTILINE,
)
FRONTMATTER_RE = re.compile(r"^---\n(.*?)\n---", re.DOTALL)
METADATA_MILESTONES_RE = re.compile(r"milestones\s*:\s*\"?([^\n\"]+)\"?")
MILESTONE_TOKEN_RE = re.compile(r"\d+[a-z]?")


def parse_milestones_table(text: str) -> dict[str, list[str]]:
    """Return {milestone_id: [dep, dep, ...]}."""
    deps: dict[str, list[str]] = {}
    for match in MILESTONES_TABLE_RE.finditer(text):
        milestone_id = match.group(1).strip()
        depends_on_raw = match.group(3).strip()
        if depends_on_raw in {"—", "-", "", "n/a"}:
            deps[milestone_id] = []
            continue
        dep_ids = MILESTONE_TOKEN_RE.findall(depends_on_raw)
        deps[milestone_id] = dep_ids
    return deps


def parse_frontmatter_completed(skill_md: str) -> set[str]:
    """Return the set of milestones the frontmatter says are done.

    Convention: metadata.milestones lists the *current* milestone and everything
    before it. For example "1-6a" means milestones 1, 2, 3, 4, 5, 6a are done.
    """
    fm = FRONTMATTER_RE.search(skill_md)
    if not fm:
        raise SystemExit("error: no frontmatter in SKILL.md")
    body = fm.group(1)
    match = METADATA_MILESTONES_RE.search(body)
    if not match:
        return set()
    raw = match.group(1).strip()
    return expand_range(raw)


def expand_range(raw: str) -> set[str]:
    """Expand '1-6a' or '1,2,3' or '8a-8d' into a set of milestone ids."""
    completed: set[str] = set()
    for part in re.split(r"\s*,\s*", raw):
        if "-" in part:
            start, end = part.split("-", 1)
            completed.update(expand_span(start.strip(), end.strip()))
        elif part.strip():
            completed.add(part.strip())
    return completed


CANONICAL_ORDER = [
    "1", "2", "3", "4", "5",
    "6a", "6b",
    "7a", "7b", "7c", "7d",
    "8a", "8b", "8c", "8d",
]


def expand_span(start: str, end: str) -> list[str]:
    """Expand a span like '1'..'6a' or '8a'..'8d' safely."""
    if start in CANONICAL_ORDER and end in CANONICAL_ORDER:
        i0 = CANONICAL_ORDER.index(start)
        i1 = CANONICAL_ORDER.index(end)
        if i0 <= i1:
            return CANONICAL_ORDER[i0 : i1 + 1]
    start_num, start_letter = split_id(start)
    end_num, end_letter = split_id(end)
    result: list[str] = []
    num = start_num
    letter = start_letter
    for _ in range(64):
        current = f"{num}{letter}" if letter else str(num)
        result.append(current)
        if current == end:
            break
        if letter and letter < "d":
            letter = chr(ord(letter) + 1)
        else:
            num += 1
            letter = "a" if num >= 6 and end_letter else ""
    return result


def split_id(mid: str) -> tuple[int, str]:
    match = re.match(r"(\d+)([a-z]?)$", mid)
    if not match:
        raise SystemExit(f"error: bad milestone id '{mid}'")
    return int(match.group(1)), match.group(2)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--current", required=True, help="Milestone to check, e.g. 6b")
    parser.add_argument(
        "--skill-path",
        default=".",
        help="Directory containing SKILL.md and references/ (default: current dir)",
    )
    args = parser.parse_args()

    skill_dir = Path(args.skill_path)
    try:
        milestones_md = (skill_dir / "references" / "milestones.md").read_text(
            encoding="utf-8"
        )
        skill_md = (skill_dir / "SKILL.md").read_text(encoding="utf-8")
    except FileNotFoundError as err:
        print(f"error: {err}", file=sys.stderr)
        return 2

    deps = parse_milestones_table(milestones_md)
    current = args.current.strip()

    if current not in deps:
        print(f"error: milestone '{current}' not in milestones table", file=sys.stderr)
        return 2

    completed = parse_frontmatter_completed(skill_md)
    required = deps[current]

    missing = [d for d in required if d not in completed]
    if missing:
        print(
            f"blocked: milestone {current} requires {required}, "
            f"missing: {missing}",
            file=sys.stderr,
        )
        return 1

    print(f"ok: milestone {current} dependencies satisfied ({required or 'none'})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
