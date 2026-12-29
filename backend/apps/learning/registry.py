"""Stable identifiers and dependencies from Hayk's catalog registry."""

TRACK_SLUGS = ("html", "css", "javascript", "python")
FINAL_MISSION = "final-01"

PREREQUISITES = {
    "html-01": (),
    "html-02": ("html-01",),
    "html-03": ("html-02",),
    "html-04": ("html-03",),
    "html-05": ("html-04",),
    "html-06": ("html-05",),
    "html-07": tuple(f"html-0{number}" for number in range(1, 7)),
    "css-01": ("html-01",),
    "css-02": ("css-01",),
    "css-03": ("css-02",),
    "css-04": ("css-03",),
    "css-05": ("css-03",),
    "css-06": ("css-05",),
    "css-07": ("css-04", "css-05", "css-06"),
    "javascript-01": ("html-01",),
    "javascript-02": ("javascript-01",),
    "javascript-03": ("javascript-02",),
    "javascript-04": ("javascript-02",),
    "javascript-05": ("javascript-03", "javascript-04"),
    "javascript-06": ("html-05", "javascript-04", "javascript-05"),
    "javascript-07": tuple(f"javascript-0{number}" for number in range(1, 7)),
    "python-01": (),
    "python-02": ("python-01",),
    "python-03": ("python-02",),
    "python-04": ("python-01",),
    "python-05": ("python-02", "python-04"),
    "python-06": ("python-04",),
    "python-07": tuple(f"python-0{number}" for number in range(2, 7)),
    FINAL_MISSION: tuple(f"{slug}-07" for slug in TRACK_SLUGS),
}

APPROVED_CHECK_TYPES = {
    FINAL_MISSION: 'final_composite',
    **{f'python-0{number}': 'python_bounded' for number in range(2, 8)},
    **{f'javascript-0{number}': 'js_bounded' for number in range(2, 8)},
    **{f'css-0{number}': 'css_structure' for number in range(2, 8)},
    **{f"html-0{number}": "html_structure" for number in range(1, 8)},
    "css-01": "css_portal", "javascript-01": "js_greeting", "python-01": "python_greeting",
}
