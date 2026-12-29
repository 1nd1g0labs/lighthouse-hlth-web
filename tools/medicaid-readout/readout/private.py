"""Keep private files out of this repository.

The registry download and the call sheets name clinicians and offices. The
repository these tools sit in is public, so every command refuses a path
inside it.
"""

import os
from pathlib import Path


class NotPrivate(ValueError):
    """A place for private files is missing, not a full path, or inside the repository."""


def repository_root() -> Path | None:
    """The folder that holds .git above these tools, or None when they are not in a repository."""
    for folder in Path(__file__).resolve().parents:
        if (folder / ".git").exists():
            return folder
    return None


def private_path(value: str | Path) -> Path:
    """Expand a leading ~ and refuse a path inside the repository."""
    path = Path(value).expanduser()
    root = repository_root()
    if root is not None and path.resolve().is_relative_to(root):
        raise NotPrivate(f"{path} is inside this repository, which is public. Use a folder outside it.")
    return path


def data_folder() -> Path:
    """The private data folder named by READOUT_DATA."""
    value = (os.environ.get("READOUT_DATA") or "").strip()
    if not value:
        raise NotPrivate("READOUT_DATA is not set. Set it to your private data folder, outside this repository.")
    path = Path(value).expanduser()
    if not path.is_absolute():
        raise NotPrivate(f"READOUT_DATA is {value!r}. Give the full path, starting with / or ~.")
    return private_path(path)
