"""Public UIT research-group directory bundled with LabLink (khcn.uit.edu.vn)."""
import json
from pathlib import Path
from typing import Any

CATALOGUE: dict[str, Any] = json.loads(Path(__file__).with_name("uit_labs.json").read_text(encoding="utf-8"))
UIT_LABS_METADATA: list[dict[str, Any]] = CATALOGUE["groups"]
_GROUPS_BY_SLUG: dict[str, dict[str, Any]] = {item["id"]: item for item in UIT_LABS_METADATA}


def demo_owner_email(slug: str) -> str:
    """Shared demo account that manages a seeded directory group."""
    if slug == "nlpuit":
        return "lecturer@lablink.demo"
    if slug == "asic":
        return "lecturer2@lablink.demo"
    return f"{slug}@lablink.demo"


def directory_supervisor(slug: str, owner_email: str) -> str | None:
    """Group lead from the public UIT directory, only for labs still owned by their seeded demo account.

    The hosted demo labels shared lecturer accounts as demo accounts, so the
    lab card must take the lead's name from the directory, not from the account.
    """
    group = _GROUPS_BY_SLUG.get(slug)
    if group is None or owner_email.casefold() != demo_owner_email(slug):
        return None
    return group.get("supervisor") or None
