
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]

required_files = [
    "CLAUDE.md",
    ".claude/rules/typescript.md",
    ".claude/rules/testing.md",
    ".claude/commands/review-check.md",
    ".claude/skills/read-only-review/SKILL.md",
]

errors = []

for filename in required_files:
    if not (ROOT / filename).is_file():
        errors.append(f"Missing file: {filename}")

# Validate CLAUDE.md imports
claude_file = ROOT / "CLAUDE.md"

if claude_file.exists():
    content = claude_file.read_text()

    for imported_file in [
        ".claude/rules/typescript.md",
        ".claude/rules/testing.md",
    ]:
        if f"@{imported_file}" not in content:
            errors.append(f"Missing import: {imported_file}")

# Validate YAML frontmatter in rules
for filename in [
    ".claude/rules/typescript.md",
    ".claude/rules/testing.md",
]:
    path = ROOT / filename

    if path.exists():
        content = path.read_text()

        if not content.startswith("---\n"):
            errors.append(f"Missing YAML frontmatter: {filename}")
        elif "\n---\n" not in content[4:]:
            errors.append(f"Unclosed YAML frontmatter: {filename}")
        elif "paths:" not in content.split("\n---\n", 1)[0]:
            errors.append(f"Missing paths field: {filename}")

# Validate forked read-only skill
skill_file = ROOT / ".claude/skills/read-only-review/SKILL.md"

if skill_file.exists():
    skill_content = skill_file.read_text()

    if not skill_content.startswith("---\n"):
        errors.append("Skill missing YAML frontmatter")
    else:
        parts = skill_content.split("\n---\n", 1)
        if len(parts) < 2:
            errors.append("Skill YAML frontmatter is not closed")
        else:
            frontmatter = parts[0]

            if "context: fork" not in frontmatter:
                errors.append("Skill missing context: fork")

            if "agent: Explore" not in frontmatter:
                errors.append("Skill missing agent: Explore")

    for required_text in [
        "Do not edit source files",
        "Do not delete or overwrite files",
        "Do not execute destructive commands",
    ]:
        if required_text.lower() not in skill_content.lower():
            errors.append(f"Skill missing restriction: {required_text}")

if errors:
    print("VALIDATION FAILED")
    for error in errors:
        print("-", error)
    sys.exit(1)

print("OK")
sys.exit(0)

