from __future__ import annotations

RATING_DIMENSIONS: dict[str, str] = {
    "market-demand": "Market & Demand",
    "solution-execution": "Solution & Execution",
    "team-founders": "Team & Founders",
    "business-model": "Business-Model Viability",
    "validation-traction": "Validation & Traction",
    "environment-runway": "Environment & Runway",
}

STARTUP_STATUSES: dict[str, dict[str, str]] = {
    "Discovery": {
        "label": "Discovery",
        "definition": "Exploring the idea and market opportunity",
        "badge_class": "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    },
    "Active": {
        "label": "Active",
        "definition": "Currently working on and pursuing this startup",
        "badge_class": "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
    },
    "Back Burner": {
        "label": "Back Burner",
        "definition": "Paused temporarily but may resume later",
        "badge_class": "bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
    },
    "Not Pursuing": {
        "label": "Not Pursuing",
        "definition": "Decided not to move forward with this startup",
        "badge_class": "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
    },
    "Exited": {
        "label": "Exited",
        "definition": "Successfully sold, acquired, or IPO'd",
        "badge_class": "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
    },
    "Archived": {
        "label": "Archived",
        "definition": "Completed or closed down the startup",
        "badge_class": "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    },
}

VISIBILITY_OPTIONS: list[tuple[str, str]] = [
    ("public", "Public"),
    ("invite-only", "Invite-only"),
    ("private", "Private"),
]

RATING_VISIBILITY_OPTIONS: list[tuple[str, str]] = [
    ("public", "Public"),
    ("inner-circle", "Inner circle"),
    ("private", "Private"),
]

MAX_COMMENT_DEPTH = 4
