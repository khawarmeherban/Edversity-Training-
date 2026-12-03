import json
import sys
from pathlib import Path
from typing import Any

SAFE_ENV_TEMPLATES = {".env.example", ".env.template"}


def block(message: str) -> int:
    print(message, file=sys.stderr)
    return 2


def is_secret_environment_file(path: str) -> bool:
    filename = Path(path.replace("\\", "/")).name.casefold()
    return filename == ".env" or (
        filename.startswith(".env.") and filename not in SAFE_ENV_TEMPLATES
    )


def main() -> int:
    try:
        event: Any = json.load(sys.stdin)
    except json.JSONDecodeError:
        return block("Blocked: could not validate the requested file path.")

    if not isinstance(event, dict):
        return block("Blocked: could not validate the requested file path.")
    tool_input = event.get("tool_input", {})
    file_path = (
        tool_input.get("file_path") if isinstance(tool_input, dict) else None
    )
    if not isinstance(file_path, str) or not file_path:
        return block("Blocked: could not validate the requested file path.")
    if is_secret_environment_file(file_path):
        return block("Blocked: secret environment files are off limits.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
