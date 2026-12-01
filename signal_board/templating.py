from __future__ import annotations

from pathlib import Path

import markdown as md
from fastapi.templating import Jinja2Templates
from markupsafe import Markup

from signal_board.constants import (
    MAX_COMMENT_DEPTH,
    RATING_DIMENSIONS,
    RATING_VISIBILITY_OPTIONS,
    STARTUP_STATUSES,
    VISIBILITY_OPTIONS,
)

BASE_DIR = Path(__file__).resolve().parent
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


def render_markdown(text: str | None) -> Markup:
    if not text:
        return Markup("")
    html = md.markdown(text, extensions=["fenced_code", "tables", "nl2br"])
    return Markup(html)


def short_date(iso_str: str | None) -> str:
    if not iso_str:
        return ""
    return iso_str[:10]


templates.env.filters["markdown"] = render_markdown
templates.env.filters["short_date"] = short_date

templates.env.globals.update(
    RATING_DIMENSIONS=RATING_DIMENSIONS,
    STARTUP_STATUSES=STARTUP_STATUSES,
    VISIBILITY_OPTIONS=VISIBILITY_OPTIONS,
    RATING_VISIBILITY_OPTIONS=RATING_VISIBILITY_OPTIONS,
    MAX_COMMENT_DEPTH=MAX_COMMENT_DEPTH,
)
