#!/usr/bin/env python3
"""Public Google Drive folder synchronizer for the Lucra catalogue."""

from __future__ import annotations

import html
import io
import json
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal, ROUND_HALF_UP
from functools import lru_cache
from http.client import HTTPException
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from openpyxl import load_workbook
from tools.material_rules import classify
from tools.cover_photos import preview_size, refresh_covers
from tools.restore_published_inventory import catalogue_dates, merge_dates

ROOT_FOLDER_ID = "1eEHJTGshR3HcP8bbW21eMIVsdM1IDemp"
LEGACY_ROOT_FOLDER_ID = "17u1Vo3es5lO07Z0__mfu5ugXCOaTkf4Z"
ROOT_FOLDER_URL = f"https://drive.google.com/drive/folders/{ROOT_FOLDER_ID}"
OUTPUT = Path(__file__).parent / "data" / "inventory.json"
OVERFLOW_MANIFEST_PATH = Path(__file__).parent / "data" / "drive_overflow.json"
SYNC_HISTORY_LIMIT = 5
USER_AGENT = "Mozilla/5.0 (compatible; LucraInventory/1.0)"
ITEM_PATTERN = re.compile(
    r'<div[^>]*data-id="([^"]+)"[^>]*>.*?<strong[^>]*>(.*?)</strong>', re.S
)
ROW_ITEM_PATTERN = re.compile(r'<tr[^>]*data-id="([^"]+)"[^>]*>(.*?)</tr>', re.S)
STRONG_PATTERN = re.compile(r'<strong[^>]*>(.*?)</strong>', re.S)
ARIA_LABEL_PATTERN = re.compile(r'aria-label="([^"]+)"', re.I)
TAG_PATTERN = re.compile(r"<[^>]+>")
SLAB_PATTERN = re.compile(r"^\s*(\d+)\s*\.\s*(jpe?g|png|webp|heic|heif)$", re.I)
IMAGE_PATTERN = re.compile(r"\.(jpe?g|png|webp|heic|heif)$", re.I)
VIDEO_PATTERN = re.compile(r"\.(mp4|mov|webm)$", re.I)
FILE_PATTERN = re.compile(r"\.(jpe?g|png|webp|heic|heif|mp4|mov|webm|xlsx?)$", re.I)
CAMERA_IMAGE_PATTERN = re.compile(r"^(?:IMG|DSC|PXL)[ _-]?\d+\.(?:jpe?g|png|webp|heic|heif)$", re.I)
THUMBNAIL_STEM_PATTERN = re.compile(r"^(?:kapak|cover|thumbnail)$", re.I)
PACKING_LIST_PATTERN = re.compile(r"\bpacking\s+list\b", re.I)
BUNDLE_CODE_PATTERN = re.compile(r"(?:^|\s)([AKLM]\d+)_?\s*$", re.I)
# Bundle identities confirmed by Lucra; retain source warnings for stale workbook names.
BUNDLE_CODE_OVERRIDES = {"1ymEytWFHs-eql33_EzeWOV80PuuOJc9V": "K6269"}  # confirmed 2026-11-02
SOURCE_CODE_PATTERN = re.compile(r"\b([AKLM]\d+)\b", re.I)
MYSTIC_GREY_PATTERN = re.compile(r"\bmystic\s+grey\b", re.I)
DISPLAY_NAME_ALIASES = {
    "nebula wave": "Nebula Wave",
    "sunset dlomite": "Sunset Dolomite",
}
SURFACE_TRANSLATIONS = {
    "cilali": "Polished",
    "cilali yuzey": "Polished",
    "polish": "Polished",
    "polished": "Polished",
    "honlu": "Honed",
    "honlu yuzey": "Honed",
    "honed": "Honed",
    "deri": "Leather",
    "deri yuzey": "Leather",
    "leather": "Leather",
    "leather finish": "Leather",
    "ham": "Raw",
    "islenmemis": "Raw",
    "raw": "Raw",
    "mat": "Matte",
    "matte": "Matte",
    "fircalı": "Brushed",
    "fircali": "Brushed",
    "brushed": "Brushed",
    "kumlu": "Sandblasted",
    "kumlanmis": "Sandblasted",
    "sandblasted": "Sandblasted",
    "bookmatch": "Bookmatched",
    "bookmatched": "Bookmatched",
    "htl": "HTL",
    "patina": "Patinato",
    "patinali": "Patinato",
    "patinato": "Patinato",
    "natural": "Natural",
}
# Some source labels are not customer-facing surface descriptions. Keep these
# exclusions narrow so other bundles can still expose the same label when it
# is genuinely meaningful in their packing list.
SURFACE_EXCLUSIONS_BY_CODE = {
    "K6169": {"HTL"},
}
REQUEST_LOCK = threading.Lock()
LAST_REQUEST_AT = 0.0
MIN_REQUEST_GAP = 0.35
NESTED_FOLDER_TIMEOUT = 8
NESTED_FOLDER_ATTEMPTS = 1
MAX_WORKERS = 3
RESERVED_PREFIX_PATTERN = re.compile(r"^\s*(?:reserved|reseved)\b\s*(?:-\s*)?", re.I)
L1014_PATTERN = re.compile(r"\bL1014\b", re.I)
# The public root listing can omit this bundle because Google exposes only a
# limited number of children anonymously. Keep the known public folder ID as a
# targeted read-only fallback so the bundle and its packing list are always
# attempted; nested photo folders remain optional media.
L1014_FOLDER_ID = "1oLzjli-9t_kFxlx2geGa-r7CeztqemXn"
L1014_FOLDER_NAME = "Rosso Levanto L1014"

try:
    OVERFLOW_MANIFEST = json.loads(OVERFLOW_MANIFEST_PATH.read_text(encoding="utf-8"))
except (FileNotFoundError, json.JSONDecodeError):
    OVERFLOW_MANIFEST = {}

SOURCE_MIGRATION = json.loads(
    (Path(__file__).parent / "data" / "source_migration.json").read_text(encoding="utf-8")
)


def fetch(url: str, timeout: int = 35, attempts: int = 3, *, limit: int | None = None) -> bytes:
    global LAST_REQUEST_AT
    last_error = None
    for attempt in range(attempts):
        with REQUEST_LOCK:
            wait = MIN_REQUEST_GAP - (time.monotonic() - LAST_REQUEST_AT)
            if wait > 0:
                time.sleep(wait)
            LAST_REQUEST_AT = time.monotonic()
        request = Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urlopen(request, timeout=timeout) as response:
                return response.read(limit) if limit is not None else response.read()
        except Exception as exc:
            last_error = exc
            if attempt < attempts - 1:
                time.sleep(1.5 * (2**attempt))
    raise last_error


def describe_error(exc: Exception) -> str:
    """Return a short, useful error for the sync report and UI."""
    message = str(exc).strip()
    return f"{type(exc).__name__}: {message}" if message else type(exc).__name__


def is_file_item(name: str) -> bool:
    return bool(FILE_PATTERN.search(name) or PACKING_LIST_PATTERN.search(name))


def is_packing_list_item(item: dict[str, str]) -> bool:
    name = item.get("name", "")
    # Several authoritative files are named only with their bundle code
    # (for example ``M2878.xlsx``).  Drive may also classify an Excel file as
    # ``unknown`` in the anonymous HTML, so the extension is an important
    # read-only fallback in addition to the friendly-name checks.
    return bool(
        PACKING_LIST_PATTERN.search(name)
        or item.get("kind") == "spreadsheet"
        or re.search(r"\.xlsx?$", name, re.I)
    )


def is_bundle_folder(name: str) -> bool:
    """Recognize coded bundle folders even when their media listing is sparse."""
    clean_name = RESERVED_PREFIX_PATTERN.sub("", name).strip()
    # A few Drive bundles use only the stock code as their folder name
    # (for example ``K6170``). Keep these as bundles even when their child
    # images have no file extension and therefore look like folders to the
    # anonymous Drive HTML parser.
    return bool(BUNDLE_CODE_PATTERN.search(clean_name) or SOURCE_CODE_PATTERN.search(clean_name))


def is_l1014_folder(name: str) -> bool:
    return bool(L1014_PATTERN.search(name))


def source_codes(value: str | None) -> list[str]:
    return sorted({match.group(1).upper() for match in SOURCE_CODE_PATTERN.finditer(str(value or ""))})


def canonical_display_name(value: str | None) -> str:
    text = " ".join(str(value or "").split())
    text = re.sub(r"\b[AKLM]\d+\b", "", text, flags=re.I).strip(" -_/ ")
    text = re.sub(r"\s+honed\s*$", "", text, flags=re.I).strip(" -_/ ")
    text = " ".join(text.split())
    return DISPLAY_NAME_ALIASES.get(text.casefold(), text)


def normalize_surface_type(value: str | None) -> str:
    """Translate packing-list surface labels into stable English display values."""
    text = " ".join(str(value or "").split()).strip()
    if not text:
        return ""
    # Normalize Turkish letters before matching, while keeping the original
    # value in ``finish`` for source-level traceability.
    text = text.translate(str.maketrans({"ı": "i", "İ": "I", "ş": "s", "Ş": "S", "ğ": "g", "Ğ": "G", "ü": "u", "Ü": "U", "ö": "o", "Ö": "O", "ç": "c", "Ç": "C"}))
    parts = re.split(r"\s*(?:&|\+|/|\band\b|\bve\b|-)\s*", text, flags=re.I)
    normalized = []
    for part in parts:
        token = " ".join(part.split()).strip()
        if not token:
            continue
        key = token.casefold()
        translated = SURFACE_TRANSLATIONS.get(key)
        if translated is None:
            translated = " ".join(word[:1].upper() + word[1:].lower() for word in token.split())
        if translated not in normalized:
            normalized.append(translated)
    return " · ".join(normalized)


def remove_excluded_surface_types(value: str | None, code: str | None) -> str:
    excluded = {label.casefold() for label in SURFACE_EXCLUSIONS_BY_CODE.get(str(code or "").upper(), set())}
    if not excluded:
        return str(value or "").strip()
    return " · ".join(
        part.strip()
        for part in str(value or "").split(" · ")
        if part.strip() and part.strip().casefold() not in excluded
    )


def looks_like_surface_type(value: str | None) -> bool:
    """Recognize surface values in layouts where the surface column is unlabeled."""
    normalized = normalize_surface_type(value).casefold()
    return bool(
        re.search(r"polish|honed|raw|leather|surface|finish|cilali|honlu|deri|ham|bookmatch|brushed|fircali|kumlu|patina", str(value or ""), re.I)
        or any(term in normalized for term in ("polished", "honed", "leather", "raw", "matte", "brushed", "sandblasted", "bookmatched", "patinato"))
    )


def extract_surface_type(value: str | None) -> str:
    """Extract surface words embedded in a material description."""
    text = str(value or "").translate(str.maketrans({"ı": "i", "İ": "I", "ş": "s", "Ş": "S", "ğ": "g", "Ğ": "G", "ü": "u", "Ü": "U", "ö": "o", "Ö": "O", "ç": "c", "Ç": "C"}))
    terms = (
        (r"polish|cilali", "Polished"),
        (r"honed|honlu", "Honed"),
        (r"leather|deri", "Leather"),
        (r"raw|ham|islenmemis", "Raw"),
        (r"bookmatch", "Bookmatched"),
        (r"brushed|fircali", "Brushed"),
        (r"sandblast|kuml", "Sandblasted"),
        (r"matte|\bmat\b", "Matte"),
        (r"patina", "Patinato"),
        (r"\bhtl\b", "HTL"),
    )
    return " · ".join(label for pattern, label in terms if re.search(pattern, text, re.I))


def compact_mystic_image_label(value: str | None) -> str:
    """Use the trailing image sequence for the Mystic Grey gallery labels."""
    text = re.sub(r"\.[^.]+$", "", str(value or "").strip())
    match = re.search(r"(\d+)$", text)
    if not match:
        return text
    digits = match.group(1)
    number = int(digits)
    return str(number) if number < 10 else digits[-2:]


def thumbnail_stem(value: str | None) -> str:
    """Return a filename stem normalized for thumbnail matching."""
    return re.sub(r"\.[^.]+$", "", str(value or "").strip()).strip()


def is_named_thumbnail(image: dict) -> bool:
    return bool(THUMBNAIL_STEM_PATTERN.fullmatch(thumbnail_stem(image.get("name"))))


def select_thumbnail_image(slab_images: list[dict], extra_images: list[dict]) -> tuple[dict | None, str | None]:
    """Choose the stable product preview without changing gallery ordering."""
    all_images = [*slab_images, *extra_images]
    named = next((image for image in all_images if is_named_thumbnail(image)), None)
    if named:
        return named, "named"
    numbered_slabs = [image for image in slab_images if int(image.get("number", 0) or 0) > 0]
    slabs_at_or_after_five = [image for image in numbered_slabs if int(image["number"]) >= 5]
    if slabs_at_or_after_five:
        preferred = min(slabs_at_or_after_five, key=lambda image: (int(image["number"]), image.get("view", 0)))
        return preferred, "nearest-slab-5"
    slabs_before_five = [image for image in numbered_slabs if int(image["number"]) < 5]
    if slabs_before_five:
        preferred = max(slabs_before_five, key=lambda image: (int(image["number"]), -image.get("view", 0)))
        return preferred, "nearest-slab-5"
    first_slab = slab_images[0] if slab_images else None
    if first_slab:
        return first_slab, "first-slab"
    return (all_images[0], "first-image") if all_images else (None, None)


def source_code_warnings(folder_name: str, packing_name: str | None) -> list[dict[str, object]]:
    folder_codes = source_codes(folder_name)
    packing_codes = source_codes(packing_name)
    if not folder_codes or not packing_codes:
        return []
    folder_code = folder_codes[-1]
    if (
        re.search(r"\bnebula\s+wave\b", folder_name, re.I)
        and folder_code == "L009"
        and "L1009" in packing_codes
    ):
        return []
    if folder_code in packing_codes:
        return []
    return [
        {
            "kind": "source-code-mismatch",
            "folderCode": folder_code,
            "packingCodes": packing_codes,
            "message": f"Folder code {folder_code} does not match packing-list name code(s): {', '.join(packing_codes)}.",
        }
    ]


def inventory_script_path() -> Path:
    return OUTPUT.with_name("inventory.js")


def inventory_script_contents(payload: dict) -> str:
    return "// Generated from inventory.json by sync_drive.py.\nwindow.LUCRA_INVENTORY = " + json.dumps(
        payload, ensure_ascii=False, indent=2
    ) + ";\n"


def sync_history_path() -> Path:
    return OUTPUT.with_name("sync_history.json")


def sync_status_path() -> Path:
    return OUTPUT.with_name("sync_status.json")


def read_sync_history() -> list[dict]:
    try:
        raw = json.loads(sync_history_path().read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    runs = raw.get("runs", []) if isinstance(raw, dict) else raw
    return [run for run in runs if isinstance(run, dict)][:SYNC_HISTORY_LIMIT] if isinstance(runs, list) else []


def sync_run_record(payload: dict, status: str = "success", attempted_at: str | None = None, message: str | None = None, workflow_url: str | None = None) -> dict:
    report = payload.get("report", {})
    record = {
        "status": status,
        "attemptedAt": attempted_at or payload.get("syncedAt"),
        "syncedAt": payload.get("syncedAt") if status == "success" else None,
        "bundles": report.get("bundles", len(payload.get("products", []))) if status == "success" else None,
        "added": report.get("added", 0) if status == "success" else None,
        "updated": report.get("updated", 0) if status == "success" else None,
        "unchanged": report.get("unchanged", 0) if status == "success" else None,
        "warnings": len(payload.get("warnings", [])) if status == "success" else None,
        "errors": len(payload.get("errors", [])) if status == "success" else None,
        "addedFolders": report.get("addedFolders", [])[:20] if status == "success" else [],
        "updatedFolders": report.get("updatedFolders", [])[:20] if status == "success" else [],
    }
    if message:
        record["message"] = message
    if workflow_url:
        record["workflowUrl"] = workflow_url
    return record


def write_json_atomic(path: Path, payload: dict) -> None:
    path.parent.mkdir(exist_ok=True)
    temporary = path.with_suffix(f"{path.suffix}.tmp")
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)


def embedded_folder_items(raw: str) -> list[dict[str, str]]:
    """Read Drive's public embedded listing, which can expose >50 files."""
    items = []
    for file_id, entry in re.findall(r'id="entry-([^"]+)"(.*?)(?=id="entry-|</body>|$)', raw, re.S):
        title = re.search(r'<div[^>]*class="[^"]*\bflip-entry-title\b[^"]*"[^>]*>(.*?)</div>', entry, re.S)
        if not title:
            continue
        name = " ".join(html.unescape(TAG_PATTERN.sub("", title.group(1))).split())
        if re.search(r'application/(?:vnd\.google-apps\.spreadsheet|vnd\.openxmlformats-officedocument\.spreadsheetml|vnd\.ms-excel)|Microsoft Excel|alt="Spreadsheet"', entry, re.I):
            kind = "spreadsheet"
        elif re.search(r'type/image/|alt="Image"', entry, re.I):
            kind = "image"
        elif re.search(r'type/video/|alt="Video"', entry, re.I):
            kind = "video"
        else:
            kind = "unknown"
        items.append({"id": file_id, "name": name, "kind": kind})
    return items


@lru_cache(maxsize=512)
def folder_items(folder_id: str, timeout: int = 35, attempts: int = 3) -> list[dict[str, str]]:
    raw = fetch(f"https://drive.google.com/drive/folders/{folder_id}", timeout=timeout, attempts=attempts).decode("utf-8")
    found: list[dict[str, str]] = []
    seen: set[str] = set()

    # In the public Drive list, some image files have no extension. L1014
    # uses names such as "3" and "Bookmatched1". The row markup identifies
    # these as images even though the name alone looks like a folder.
    row_items = []
    for file_id, row in ROW_ITEM_PATTERN.findall(raw):
        names = STRONG_PATTERN.findall(row)
        aria_labels = ARIA_LABEL_PATTERN.findall(row)
        if names:
            raw_name = names[-1]
        else:
            raw_name = next(
                (
                    candidate
                    for label in reversed(aria_labels)
                    for candidate in [
                        re.sub(
                            r"\s+(?:image|folder|file|spreadsheet|microsoft excel|video|shared)\b.*$",
                            "",
                            label,
                            flags=re.I,
                        ).strip()
                    ]
                    if candidate
                ),
                None,
            )
        if not raw_name:
            continue
        if re.search(r"<title>\s*image\s*</title>|aria-label=\"[^\"]*\bimage\b[^\"]*\"", row, re.I):
            kind = "image"
        elif re.search(r"microsoft\s+excel|spreadsheet", row, re.I):
            kind = "spreadsheet"
        elif re.search(r"<title>\s*video\s*</title>|aria-label=\"[^\"]*\bvideo\b[^\"]*\"", row, re.I):
            kind = "video"
        else:
            kind = "unknown"
        row_items.append((file_id, raw_name, kind))
    candidates = row_items or [(file_id, raw_name, "unknown") for file_id, raw_name in ITEM_PATTERN.findall(raw)]
    for file_id, raw_name, kind in candidates:
        if file_id in seen:
            continue
        name = " ".join(html.unescape(TAG_PATTERN.sub("", raw_name)).split())
        found.append({"id": file_id, "name": name, "kind": kind})
        seen.add(file_id)
    # The regular public listing stops at 50 entries. The embedded public
    # view is a second independent discovery source; request it for full
    # listings or media folders where no packing file was visible.
    listing_may_be_truncated = len(found) >= 50
    needs_expanded_listing = listing_may_be_truncated or (
        not any(is_packing_list_item(item) for item in found)
        and any(item["kind"] in {"image", "video"} or IMAGE_PATTERN.search(item["name"]) or VIDEO_PATTERN.search(item["name"]) for item in found)
    )
    if needs_expanded_listing:
        try:
            expanded_raw = fetch(
                "https://drive.google.com/embeddedfolderview?" + urlencode({"id": folder_id}),
                timeout=timeout, attempts=attempts,
            ).decode("utf-8")
            expanded = embedded_folder_items(expanded_raw)
            if not expanded:
                raise ValueError("Expanded public listing returned no recognizable entries.")
            by_id = {item["id"]: item for item in found}
            for item in expanded:
                if item["id"] in seen:
                    if by_id[item["id"]]["kind"] == "unknown":
                        by_id[item["id"]]["kind"] = item["kind"]
                    continue
                found.append(item)
                seen.add(item["id"])
        except Exception as exc:
            # Keep available photos and the audited fallback IDs, but make
            # discovery failures visible instead of claiming no Excel exists.
            found[0]["discoveryWarning"] = "Expanded folder discovery failed: " + describe_error(exc)
    # Only a listing at Drive's 50-entry limit needs saved overflow IDs.
    # A shorter live listing is authoritative: adding old cached entries
    # would resurrect removed photos or packing lists (Alexander Black).
    overflow_items = OVERFLOW_MANIFEST.get(folder_id, {}).get("items", []) if listing_may_be_truncated else []
    for item in overflow_items:
        if item["id"] in seen:
            continue
        # A saved ID can outlive public access, even alongside a public file
        # with the same name. Require an anonymous image before restoring it.
        if item.get("kind") == "image" or IMAGE_PATTERN.search(item["name"]):
            try:
                preview_size(item["id"], fetch, attempts=2)
            except (OSError, ValueError, HTTPException):
                # Login HTML, HTTP errors and timeouts are not usable photos.
                # This decision lasts one sync. Live listings always win.
                continue
        found.append({"id": item["id"], "name": item["name"], "kind": item.get("kind", "unknown")})
        seen.add(item["id"])
    return found


def download_file(file_id: str) -> bytes:
    query = urlencode({"id": file_id, "export": "download", "confirm": "t"})
    return fetch(f"https://drive.usercontent.google.com/download?{query}", timeout=45)


def clean_number(value):
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, str):
        value = value.strip().replace("\xa0", " ").replace(",", ".")
        match = re.search(r"-?\d+(?:\.\d+)?", value)
        if not match:
            return value
        value = match.group(0)
    try:
        number = float(value)
        return int(number) if number.is_integer() else round(number, 4)
    except (TypeError, ValueError):
        return value


def _header_text(value) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()


def _numeric(value):
    if isinstance(value, str) and not re.fullmatch(r"\s*-?\d+(?:[.,]\d+)?\s*", value):
        return None
    number = clean_number(value)
    return number if isinstance(number, (int, float)) and not isinstance(number, bool) else None


def _round_area(value) -> float:
    return float(Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def _find_column(headers: list[str], predicate) -> int | None:
    return next((index for index, header in enumerate(headers) if predicate(header)), None)


def _packing_mapping(rows: list[list]) -> dict | None:
    """Find common packing-list layouts, including merged/multi-row headers."""
    for header_index, row in enumerate(rows):
        headers = [_header_text(cell) for cell in row]
        has_block = any("block" in header or "bundle" in header for header in headers)
        has_measure = any("pcs" in header or "sqm" in header or "m2" in header for header in headers)
        if not has_block or not has_measure:
            continue

        block_col = _find_column(headers, lambda header: "block" in header or "bundle" in header)
        material_col = _find_column(headers, lambda header: any(token in header for token in ("material", "product", "description")))
        finish_col = _find_column(headers, lambda header: "finish" in header or "surface" in header)
        pcs_col = _find_column(headers, lambda header: "pcs" in header or "pieces" in header)
        sqm_candidates = [
            index
            for index, header in enumerate(headers)
            if "sqm" in header or "m2" in header or "m²" in header
        ]
        sqm_col = next(
            (
                index
                for index in sqm_candidates
                if not any(token in headers[index] for token in ("total", "bundle", "bandil", "band l"))
            ),
            sqm_candidates[0] if sqm_candidates else None,
        )
        width_col = _find_column(headers, lambda header: header in {"width", "w"} or header.startswith("width "))
        height_col = _find_column(headers, lambda header: header in {"height", "h"} or header.startswith("height "))
        length_col = _find_column(headers, lambda header: header in {"length", "lenght", "l"} or header.startswith("length ") or header.startswith("lenght "))
        dimensions_col = _find_column(headers, lambda header: header in {"dimension", "dimensions"} or header.startswith("dimension "))
        if dimensions_col is not None:
            # Merged Dimensions headers commonly span the next two cells.
            # The first numeric column after the block/plate reference is
            # therefore the width and the following one is the height.
            width_col, height_col = dimensions_col, dimensions_col + 1

        # Some workbooks put T/W/L on the row below a merged NET SIZES header.
        for extra_row in rows[header_index + 1 : header_index + 4]:
            for index, cell in enumerate(extra_row):
                label = _header_text(cell)
                if label == "w" and width_col is None:
                    width_col = index
                elif label == "l" and length_col is None:
                    length_col = index
        if width_col is None and height_col is not None and length_col is not None:
            width_col, height_col = height_col, length_col
        elif width_col is None and length_col is not None:
            width_col = length_col
        if height_col is None and length_col is not None:
            height_col = length_col

        if block_col is not None and material_col is not None and pcs_col is not None:
            # A merged "Material Name" header is used by some lists even
            # though each data row stores finish first and material second.
            # Likewise, a merged "Dimensions" header may leave W/L unnamed.
            sample = next(
                (
                    candidate
                    for candidate in rows[header_index + 1 : header_index + 8]
                    if any(str(cell or "").strip() for cell in candidate[block_col:])
                    and len([index for index in range(block_col + 1, len(candidate)) if _numeric(candidate[index]) is not None]) >= (4 if sqm_col is not None else 3)
                ),
                None,
            )
            if sample is not None:
                numeric_cols = [index for index in range(block_col + 1, len(sample)) if _numeric(sample[index]) is not None]
                if width_col is None or height_col is None:
                    dimension_cols = [index for index in numeric_cols if index not in {pcs_col, sqm_col}]
                    if width_col is None and dimension_cols:
                        width_col = dimension_cols[0]
                    if height_col is None and len(dimension_cols) > 1:
                        height_col = dimension_cols[1]
                if finish_col is None:
                    first_measure_col = width_col if width_col is not None else numeric_cols[0]
                    text_cols = [
                        index
                        for index in range(block_col + 1, first_measure_col)
                        if str(sample[index] or "").strip()
                    ]
                    if len(text_cols) >= 2:
                        first_text, second_text = (str(sample[index]).strip() for index in text_cols[:2])
                        first_is_finish = looks_like_surface_type(first_text)
                        second_is_thickness = bool(re.fullmatch(r"\d+(?:[.,]\d+)?\s*(?:cm|mm)", second_text, re.I))
                        if second_is_thickness:
                            # The second text cell is thickness, not a
                            # finish; the product cell may already include
                            # its finish wording.
                            material_col, finish_col = text_cols[0], None
                        elif first_is_finish:
                            finish_col, material_col = text_cols[0], text_cols[1]
                        else:
                            material_col, finish_col = text_cols[0], text_cols[1]
            if sqm_col is None and (width_col is None or height_col is None):
                continue
            return {
                "start": header_index + 1,
                "block": block_col,
                "material": material_col,
                "finish": finish_col,
                "width": width_col,
                "height": height_col,
                "pcs": pcs_col,
                "sqm": sqm_col,
            }

    # Some sheets label only the bundle subtotal column. Require both the
    # multiline block reference and slab labels, and reconcile the grand total.
    for start, row in enumerate(rows):
        if len(row) < 10 or not re.fullmatch(r"[A-Z]+\d+\s+\d+\.\s*BUNDLE", str(row[0] or "").strip(), re.I):
            continue
        if not any(len(header) >= 10 and _header_text(header[9]) == "bundle m2" for header in rows[:start]):
            continue
        if not _header_text(row[1]).startswith("slab no ") or not looks_like_surface_type(row[2]):
            continue
        for total in rows[start + 1:]:
            if len(total) < 9 or any(str(x or "").strip() for x in total[:7]):
                continue
            pcs, area = _numeric(total[7]), _numeric(total[8])
            if pcs and area and pcs > 0 and area > 0:
                return {
                    "start": start, "block": 0, "finish": 2, "material": 3,
                    "width": 5, "height": 6, "pcs": 7, "sqm": 8,
                    "expected": (pcs, _round_area(area)),
                }
        return None

    # A few packing lists have no labels at all, but their first data row has
    # a block reference followed by finish/material text and four numeric
    # columns: width, length, pcs, sqm.
    for row_index, row in enumerate(rows):
        block_col = next(
            (
                index
                for index, cell in enumerate(row)
                if re.fullmatch(r"[A-Z]{1,3}[0-9][A-Z0-9-]{3,}", str(cell or "").strip(), re.I)
            ),
            None,
        )
        if block_col is None:
            continue
        numeric_cols = [index for index in range(block_col + 1, len(row)) if _numeric(row[index]) is not None]
        if len(numeric_cols) < 3:
            continue
        text_cols = [index for index in range(block_col + 1, numeric_cols[0]) if str(row[index] or "").strip()]
        if len(text_cols) < 2:
            continue
        first_text, second_text = str(row[text_cols[0]]).strip(), str(row[text_cols[1]]).strip()
        finish_first = looks_like_surface_type(first_text)
        return {
            "start": row_index,
            "block": block_col,
            "material": text_cols[1] if finish_first else text_cols[0],
            "finish": text_cols[0] if finish_first else text_cols[1],
            "width": numeric_cols[0],
            "height": numeric_cols[1],
            "pcs": numeric_cols[2],
            "sqm": numeric_cols[3] if len(numeric_cols) > 3 else None,
        }
    return None


def parse_packing_list(content: bytes) -> dict:
    workbook = load_workbook(io.BytesIO(content), data_only=True, read_only=True)
    rows = [list(row) for row in workbook.active.iter_rows(values_only=True)]
    mapping = _packing_mapping(rows)
    if mapping is None:
        return {"lines": [], "totalPcs": None, "totalSqm": None, "parseWarning": "No recognizable packing-list columns."}

    lines = []
    current_material = ""
    current_finish = ""
    declared_total_pcs = None
    declared_total_sqm = None
    for row in rows[mapping["start"] :]:
        cells = list(row)

        def cell_at(column):
            return cells[column] if column is not None and column < len(cells) else None

        raw_block = cell_at(mapping["block"])
        raw_material = cell_at(mapping["material"])
        raw_finish = cell_at(mapping["finish"])
        row_text = " ".join(str(cell or "").strip() for cell in cells if str(cell or "").strip())
        is_total = bool(re.search(r"\b(?:grand\s+)?total\b|\btoplam\b|total\s+(?:sqm|m2|area)", row_text, re.I))
        if is_total:
            total_pcs = _numeric(cell_at(mapping["pcs"]))
            total_sqm = _numeric(cell_at(mapping["sqm"]))
            if total_pcs is not None:
                declared_total_pcs = total_pcs
            if total_sqm is not None:
                declared_total_sqm = total_sqm
            continue
        if str(raw_material or "").strip():
            current_material = str(raw_material).strip()
        if str(raw_finish or "").strip():
            current_finish = str(raw_finish).strip()
        material = current_material
        finish = current_finish
        width, height = _numeric(cell_at(mapping["width"])), _numeric(cell_at(mapping["height"]))
        pcs, sqm = _numeric(cell_at(mapping["pcs"])), _numeric(cell_at(mapping["sqm"]))
        if not material or pcs is None:
            continue
        # Skip grand-total rows that would otherwise inherit the previous
        # material. Continuation rows still pass because they have dimensions.
        if width is None and height is None and not str(raw_block or "").strip() and not str(raw_material or "").strip():
            continue
        if sqm is None and width is not None and height is not None:
            sqm = _round_area(width * height * pcs / 10000)
        normalized_surface = normalize_surface_type(finish) if looks_like_surface_type(finish) else ""
        if not normalized_surface and not finish:
            normalized_surface = extract_surface_type(material)
        if normalized_surface.casefold() == normalize_surface_type(material).casefold():
            normalized_surface = ""
        lines.append(
            {
                "block": str(raw_block or "").strip(),
                "finish": finish,
                "surfaceType": normalized_surface,
                "material": material,
                "widthCm": width,
                "heightCm": height,
                "pcs": pcs,
                "sqm": sqm,
            }
        )
    total_pcs = sum(line["pcs"] for line in lines if isinstance(line["pcs"], (int, float)))
    total_sqm = _round_area(sum(line["sqm"] for line in lines if isinstance(line["sqm"], (int, float))))
    if "expected" in mapping and (total_pcs, total_sqm) != mapping["expected"]:
        return {"lines": [], "totalPcs": None, "totalSqm": None,
                "parseWarning": "Slab rows do not match the declared packing totals."}
    if not total_pcs and declared_total_pcs:
        total_pcs = declared_total_pcs
    if not total_sqm and declared_total_sqm:
        total_sqm = _round_area(declared_total_sqm)
    result = {"lines": lines, "totalPcs": total_pcs or None, "totalSqm": total_sqm or None}
    if not lines:
        result["parseWarning"] = "Excel file found, but no readable packing rows were detected."
    return result


def _pdf_bundle_rows(table, lot_code=None):
    """Read the ruled Turkish bundle table. Merged cells start a new bundle."""
    header = ["BUNDLE NO", "", "", "YÜKSEKLİK", "UZUNLUK", "ADET", "M2", "BUNDLE M2"]
    rows = [[str(cell or "").strip() for cell in row] for row in table if any(row)]
    if len(rows) < 3 or rows[0] != header or any(len(row) != 8 for row in rows):
        raise ValueError("Unrecognized PDF packing table.")
    footer = rows[-1]
    lines = []
    bundles = {}
    block = None
    for code, finish, material, height, width, pcs, area, subtotal in rows[1:-1]:
        if code:
            if code in bundles or not re.fullmatch(r"[A-Z]+\d+", code):
                raise ValueError("Invalid PDF bundle number.")
            if lot_code and lot_code != "—" and not re.fullmatch(re.escape(lot_code) + r"\d{4}", code):
                raise ValueError("PDF bundle number does not match the lot.")
            block = code
            bundles[block] = [_numeric(subtotal), 0]
        elif not block or subtotal:
            raise ValueError("Incomplete PDF bundle.")
        height, width, pcs, area = map(_numeric, (height, width, pcs, area))
        if not material or not finish or not all(isinstance(n, int) and n > 0 for n in (height, width, pcs)):
            raise ValueError("Incomplete PDF packing row.")
        # The footer includes fractional cm² conversions before rounding. Adding
        # printed line areas instead can incorrectly change the last decimal.
        cm2 = height * width * pcs
        if _round_area(cm2 / 10000) != area:
            raise ValueError("PDF area does not match slab dimensions.")
        bundles[block][1] += cm2
        lines.append({"block": block, "finish": finish, "surfaceType": normalize_surface_type(finish),
                      "material": material, "widthCm": width, "heightCm": height, "pcs": pcs, "sqm": area})
    if any(_round_area(cm2 / 10000) != subtotal for subtotal, cm2 in bundles.values()):
        raise ValueError("PDF bundle area does not match its rows.")
    count = sum(line["pcs"] for line in lines)
    area = _round_area(sum(cm2 for _, cm2 in bundles.values()) / 10000)
    if any(footer[:5]) or list(map(_numeric, footer[5:])) != [count, area, area]:
        raise ValueError("PDF packing totals do not match the rows.")
    return {"lines": lines, "totalPcs": count, "totalSqm": area}


def parse_packing_pdf(content: bytes, lot_code=None) -> dict:
    import pdfplumber

    with pdfplumber.open(io.BytesIO(content)) as pdf:
        tables = pdf.pages[0].extract_tables() if len(pdf.pages) == 1 else []
    if len(tables) != 1:
        raise ValueError("Expected a single PDF packing table.")
    return _pdf_bundle_rows(tables[0], lot_code)


def collect_media(items: list[dict[str, str]], *, lot_code=None) -> tuple[list, list, list, dict | None, str | None, str | None, list[dict[str, str]]]:
    slab_images, extra_images, videos = [], [], []
    camera_images = []
    nested_folders = []
    skipped_photo_folders = []
    packing = None
    packing_name = None
    packing_file_id = None

    pending_pdfs = []

    def read_packing(item):
        nonlocal packing, packing_name, packing_file_id
        if packing and packing.get("lines"):
            return
        if item["name"].lower().endswith(".pdf"):
            pending_pdfs.append(item)
            return
        packing_name = item["name"]
        packing_file_id = item["id"]
        try:
            packing = parse_packing_list(download_file(item["id"]))
        except Exception as exc:
            packing = {"lines": [], "totalPcs": None, "totalSqm": None, "error": describe_error(exc)}

    def read_file(item, *, nested_folder_name=None):
        name = item["name"]
        slab_match = SLAB_PATTERN.match(name)
        if slab_match and (not nested_folder_name or nested_folder_name.isdigit()):
            number = int(slab_match.group(1))
            if nested_folder_name and nested_folder_name.isdigit():
                number = int(nested_folder_name)
                slab_images.append({"number": number, "label": str(number), "view": len([image for image in slab_images if image["number"] == number]) + 1, "fileId": item["id"], "name": name})
            else:
                slab_images.append({"number": number, "label": str(number), "fileId": item["id"], "name": name})
            return
        if IMAGE_PATTERN.search(name):
            if CAMERA_IMAGE_PATTERN.match(name) and not nested_folder_name:
                camera_images.append(item)
            elif nested_folder_name and nested_folder_name.isdigit():
                number = int(nested_folder_name)
                slab_images.append({"number": number, "label": str(number), "view": len([image for image in slab_images if image["number"] == number]) + 1, "fileId": item["id"], "name": name})
            else:
                label = re.sub(r"\s*\.\s*(jpe?g|png|webp|heic|heif)$", "", name, flags=re.I).strip()
                extra_images.append({"label": label, "fileId": item["id"], "name": name, "compact": bool(nested_folder_name)})
            return
        if item.get("kind") == "image":
            label = name.strip()
            if nested_folder_name and nested_folder_name.isdigit():
                number = int(nested_folder_name)
                slab_images.append({"number": number, "label": str(number), "view": len([image for image in slab_images if image["number"] == number]) + 1, "fileId": item["id"], "name": name})
            elif label.isdigit():
                slab_images.append({"number": int(label), "label": label, "fileId": item["id"], "name": name})
            else:
                extra_images.append({"label": label, "fileId": item["id"], "name": name, "compact": bool(nested_folder_name)})
            return
        if item.get("kind") == "video" or VIDEO_PATTERN.search(name):
            prefix = f"{nested_folder_name} · " if nested_folder_name else ""
            label = VIDEO_PATTERN.sub("", name).strip()
            videos.append({"label": f"{prefix}{label}", "fileId": item["id"], "name": name})
            return
        if is_packing_list_item(item):
            read_packing(item)
            return
        if not FILE_PATTERN.search(name):
            nested_folders.append(item)

    for item in items:
        read_file(item)

    def read_nested(item):
        try:
            # Nested photo folders are helpful but should never hold up the
            # bundle itself. Some public Drive subfolders respond slowly or
            # are not independently listable, so use one short attempt here.
            return item, folder_items(item["id"], timeout=NESTED_FOLDER_TIMEOUT, attempts=NESTED_FOLDER_ATTEMPTS), None
        except Exception as exc:
            return item, [], describe_error(exc)

    def walk_nested(item, nested, depth=0):
        folder_name = item["name"].strip()
        nested_folders_inside = []
        for child in nested:
            if IMAGE_PATTERN.search(child["name"]) or child.get("kind") in {"image", "video"} or VIDEO_PATTERN.search(child["name"]):
                read_file(child, nested_folder_name=folder_name)
            elif is_packing_list_item(child):
                read_packing(child)
            elif not FILE_PATTERN.search(child["name"]):
                nested_folders_inside.append(child)
        if depth >= 2:
            return
        # Read deeper photo folders through the same bounded worker pool as
        # the first nested level.  A slow optional folder must not serialize
        # the rest of the bundle's media discovery.
        deeper_futures = {nested_pool.submit(read_nested, child_folder): child_folder for child_folder in nested_folders_inside}
        for future in as_completed(deeper_futures):
            child_folder = deeper_futures[future]
            try:
                _, deeper, error = future.result()
            except Exception as exc:
                deeper, error = [], describe_error(exc)
            if error:
                skipped_photo_folders.append(
                    {
                        "name": f'{folder_name} / {child_folder["name"]}',
                        "folderId": child_folder["id"],
                        "error": error,
                    }
                )
                continue
            walk_nested(child_folder, deeper, depth + 1)

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as nested_pool:
        futures = {nested_pool.submit(read_nested, item): item for item in nested_folders}
        for future in as_completed(futures):
            item = futures[future]
            try:
                item, nested, error = future.result()
            except Exception as exc:
                nested, error = [], describe_error(exc)
            if error:
                skipped_photo_folders.append({"name": item["name"], "folderId": item["id"], "error": error})
                continue
            walk_nested(item, nested)
    # Keep existing workbook precedence, including nested Excel files.
    for item in pending_pdfs:
        if packing and packing.get("lines"):
            break
        packing_name, packing_file_id = item["name"], item["id"]
        try:
            packing = parse_packing_pdf(download_file(packing_file_id), lot_code)
        except Exception as exc:
            packing = {"lines": [], "totalPcs": None, "totalSqm": None,
                       "parseWarning": f"Cannot verify PDF packing list. {describe_error(exc)}"}

    # Some bundles (notably K6222) contain only camera-style filenames such as
    # IMG_9053.HEIC rather than 1.jpg, 2.jpg, etc. Treat those as sequential
    # slab photos when no numbered slab photos were found, while retaining all
    # other named images as supplementary views.
    if not slab_images and camera_images:
        for number, item in enumerate(sorted(camera_images, key=lambda image: image["name"].lower()), start=1):
            slab_images.append({"number": number, "label": str(number), "fileId": item["id"], "name": item["name"]})
    # Extra-only nested folders are presented as a single numbered sequence so
    # the jump controls stay compact. Numeric slab filenames sort naturally;
    # named views follow them. A nested folder containing only numeric image
    # filenames is a slab gallery in practice (for example, Tundra Grey
    # Brushed), even when its parent name does not match the usual numbered
    # folder pattern. Reclassify the numeric files as slab media while
    # retaining named views such as Bookmatch photos as supplementary media.
    compact_extras = [image for image in extra_images if image.pop("compact", False)]
    compact_extras.sort(
        key=lambda image: (
            0,
            int(re.match(r"^\s*(\d+)", image["name"]).group(1)),
        )
        if re.match(r"^\s*(\d+)", image["name"])
        else (1, image["name"].lower())
    )
    numeric_compact_extras = [
        image
        for image in compact_extras
        if re.match(r"^\s*\d+\s*\.(?:jpe?g|png|webp|heic|heif)$", image["name"], re.IGNORECASE)
    ]
    if not slab_images and numeric_compact_extras:
        compact_extra_ids = {image["fileId"] for image in numeric_compact_extras}
        for image in numeric_compact_extras:
            number = int(re.match(r"^\s*(\d+)", image["name"]).group(1))
            slab_images.append(
                {
                    "number": number,
                    "label": str(number),
                    "fileId": image["fileId"],
                    "name": image["name"],
                }
            )
        extra_images[:] = [image for image in extra_images if image.get("fileId") not in compact_extra_ids]
        compact_extras = [image for image in compact_extras if image["fileId"] not in compact_extra_ids]
    if compact_extras:
        next_extra_number = max((image["number"] for image in slab_images), default=0) + 1
        for index, image in enumerate(compact_extras, start=next_extra_number):
            image["label"] = str(index)
    extra_images.sort(
        key=lambda image: (
            0 if str(image.get("label", "")).isdigit() else 1,
            int(image["label"]) if str(image.get("label", "")).isdigit() else str(image.get("label", "")).lower(),
        )
    )
    skipped_photo_folders.sort(key=lambda folder: (folder["name"].lower(), folder["folderId"]))
    return slab_images, extra_images, videos, packing, packing_name, packing_file_id, skipped_photo_folders


def normalize_folder(folder: dict[str, str]) -> dict:
    folder_name = folder["name"]
    reserved = bool(RESERVED_PREFIX_PATTERN.match(folder_name))
    clean_name = RESERVED_PREFIX_PATTERN.sub("", folder_name).strip()
    code_match = BUNDLE_CODE_PATTERN.search(clean_name)
    embedded = SOURCE_CODE_PATTERN.search(clean_name)
    block = code_match or embedded
    code = BUNDLE_CODE_OVERRIDES.get(folder["id"], block.group(1).upper() if block else "—")
    display_name = canonical_display_name(clean_name[: code_match.start()].strip() if code_match else clean_name)
    if "_items" in folder:
        items = folder["_items"]
    else:
        # A failed discovery request is retried here. This is especially
        # important for L1014: its bundle must not disappear just because the
        # first folder listing was temporarily slow.
        items = folder_items(folder["id"], timeout=35, attempts=3)
    slab_images, extra_images, videos, packing, packing_name, packing_file_id, skipped_photo_folders = collect_media(items, lot_code=code)
    if MYSTIC_GREY_PATTERN.search(folder_name):
        # Mystic Grey's authoritative packing list numbers slabs 1–44, while
        # the Drive files use names such as M(2880)00000001.jpg. Convert those
        # numbered files into slab media so the two sources can be compared;
        # any genuinely named image remains an additional view.
        mystic_slabs = []
        mystic_extras = []
        for image in [*slab_images, *extra_images]:
            label = compact_mystic_image_label(image.get("label") or image.get("name"))
            image["label"] = label
            if label.isdigit():
                image["number"] = int(label)
                mystic_slabs.append(image)
            else:
                mystic_extras.append(image)
        slab_images, extra_images = mystic_slabs, mystic_extras
    slab_images.sort(key=lambda image: (image["number"], image.get("view", 0)))
    thumbnail_image, thumbnail_source = select_thumbnail_image(slab_images, extra_images)
    # One slab can have multiple photos, or none. Only packing data supplies stock.
    packing = packing or {"lines": [], "totalPcs": None, "totalSqm": None}
    if code == "—":
        code_sources = [packing_name or ""] + [str(line.get("block") or "") for line in packing.get("lines", [])]
        nested_code = next((match.group(1).upper() for source in code_sources if (match := re.search(r"\b([AKLM]\d+)\b", source, re.I))), None)
        if nested_code:
            # A numeric folder suffix is a block only if packing rows corroborate
            # its prefix. Do not promote a longer bundle identifier to a block.
            suffix = re.search(r"\b([0-9]{3,})$", clean_name)
            blocks = [str(line["block"]).strip().upper() for line in packing["lines"] if line.get("block")]
            short = nested_code[:1] + suffix[1] if suffix else None
            if short and blocks and all(re.fullmatch(short + r"[0-9]{4}", value) for value in blocks):
                code = short
            else:
                code = nested_code
    if display_name == "Nebula Wave" and "L1009" in source_codes(packing_name):
        code = "L1009"
    if not display_name:
        # Code-only folders still need a useful customer-facing name. Packing
        # list material is authoritative and is a safe fallback when Drive
        # provides no material name in the folder title.
        display_name = canonical_display_name(next(
            (str(line.get("material") or "").strip() for line in packing.get("lines", []) if str(line.get("material") or "").strip()),
            code if code != "—" else clean_name,
        ))
    for line in packing["lines"]:
        line["surfaceType"] = remove_excluded_surface_types(line.get("surfaceType"), code)
    source_warnings = source_code_warnings(folder_name, packing_name)
    finishes = sorted({line["finish"] for line in packing["lines"] if line.get("finish")})
    surface_types = sorted({line["surfaceType"] for line in packing["lines"] if line.get("surfaceType")})
    dimensions = sorted({f'{line["widthCm"]} × {line["heightCm"]} cm' for line in packing["lines"] if line.get("widthCm") and line.get("heightCm")})
    labels = sorted({int(image["label"]) for image in slab_images if str(image.get("label", "")).isdigit()})
    missing_numbers = []
    if labels:
        missing_numbers = [number for number in range(min(labels), max(labels) + 1) if number not in labels]
    expected_slabs = packing.get("totalPcs")
    photo_check = {
        "listedImages": len(slab_images) + len(extra_images),
        "slabImages": len(slab_images),
        "extraImages": len(extra_images),
        "expectedSlabs": expected_slabs,
        "missingNumbers": missing_numbers,
        "countMismatch": expected_slabs is not None and len(slab_images) != expected_slabs,
        "skippedFolders": skipped_photo_folders,
        "brokenImages": [],
    }
    return {
        "name": display_name,
        "folderName": folder_name,
        "folderId": folder["id"],
        "groupName": folder.get("groupName"),
        "code": code,
        "reserved": reserved,
        "finish": " / ".join(finishes) or "Natural stone",
        "surfaceTypes": surface_types,
        "pcs": packing.get("totalPcs"),
        "sqm": packing.get("totalSqm"),
        "dimensions": dimensions,
        "lines": packing.get("lines", []),
        "images": slab_images,
        "extraImages": extra_images,
        "thumbnailFileId": thumbnail_image.get("fileId") if thumbnail_image else None,
        "thumbnailLabel": thumbnail_image.get("label") if thumbnail_image else None,
        "thumbnailSource": thumbnail_source,
        "videos": videos,
        "packingList": packing_name,
        "packingListId": packing_file_id,
        "syncError": packing.get("error"),
        "packingWarning": packing.get("parseWarning"),
        "skippedPhotoFolders": skipped_photo_folders,
        "sourceWarnings": source_warnings,
        "discoveryWarnings": sorted({item["discoveryWarning"] for item in [folder, *items] if item.get("discoveryWarning")}),
        "photoCheck": photo_check,
    }


def sync_inventory(root_folder_id: str = ROOT_FOLDER_ID) -> dict:
    # folder_items is cached within one sync so repeated lookups are cheap,
    # but every manual sync must begin with a fresh view of public Drive.
    cache_clear = getattr(folder_items, "cache_clear", None)
    if callable(cache_clear):
        cache_clear()
    previous_payload = {}
    if OUTPUT.exists():
        try:
            previous_payload = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            previous_payload = {}
    root_folders = folder_items(root_folder_id)
    if root_folder_id == LEGACY_ROOT_FOLDER_ID and not any(
        folder.get("id") == L1014_FOLDER_ID or is_l1014_folder(folder.get("name", ""))
        for folder in root_folders
    ):
        root_folders.append({"id": L1014_FOLDER_ID, "name": L1014_FOLDER_NAME, "kind": "folder"})
    folders = []
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as discovery_pool:
        discovered = {discovery_pool.submit(folder_items, folder["id"]): folder for folder in root_folders}
        for future in as_completed(discovered):
            folder = discovered[future]
            try:
                children = future.result()
            except Exception:
                # Keep the folder as a candidate. normalize_folder retries
                # the listing and the final error can then be reported with
                # the actual bundle name instead of silently treating it as a
                # group with no children.
                folders.append(folder)
                continue
            if is_bundle_folder(folder["name"]) or any(is_file_item(child["name"]) for child in children):
                folders.append({**folder, "_items": children})
            else:
                # Group folders (for example Sunset Dolomite New and Tundra
                # Grey) contain the actual bundles one level below. Preserve
                # the group name on each child so the UI can search/display
                # the family even though the child folder is the product.
                if children:
                    for child in children:
                        child["groupName"] = folder["name"]
                    folders.extend(children)
                else:
                    folders.append({**folder, "_items": children})
    products = []
    errors = []
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {executor.submit(normalize_folder, folder): folder for folder in folders}
        for future in as_completed(futures):
            folder = futures[future]
            try:
                products.append(future.result())
            except Exception as exc:
                errors.append({"folder": folder["name"], "kind": "bundle", "error": describe_error(exc)})
    products.sort(key=lambda product: (product["name"].lower(), product["code"]))
    warnings = []
    for product in products:
        for warning in product.get("discoveryWarnings", []):
            warnings.append({"folder": product["folderName"], "kind": "folder-discovery", "error": warning})
        for skipped in product.get("skippedPhotoFolders", []):
            warnings.append(
                {
                    "folder": product["folderName"],
                    "photoFolder": skipped["name"],
                    "kind": "optional-photo-folder",
                    "error": skipped["error"],
                }
            )
        if product.get("syncError"):
            warnings.append(
                {
                    "folder": product["folderName"],
                    "kind": "packing-list",
                    "error": product["syncError"],
                }
            )
        if product.get("packingWarning"):
            warnings.append(
                {
                    "folder": product["folderName"],
                    "kind": "packing-list",
                    "error": product["packingWarning"],
                }
            )
        for source_warning in product.get("sourceWarnings", []):
            warnings.append(
                {
                    "folder": product["folderName"],
                    "kind": source_warning.get("kind", "source-code-mismatch"),
                    "error": source_warning.get("message", "Folder and packing-list codes do not match."),
                }
            )
    sync_timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    payload = {
        "source": f"https://drive.google.com/drive/folders/{root_folder_id}",
        "syncedAt": sync_timestamp,
        "location": "Denizli, Türkiye",
        "products": products,
        "errors": errors,
        "warnings": warnings,
    }
    OUTPUT.parent.mkdir(exist_ok=True)
    if errors and OUTPUT.exists():
        failed_names = {error["folder"] for error in errors}
        products.extend(product for product in previous_payload.get("products", []) if product.get("folderName") in failed_names)
        products.sort(key=lambda product: (product["name"].lower(), product["code"]))
        payload["products"] = products
    # L1014 is a real bundle, not an optional nested photo folder. If its
    # source folder was visible at the root but the bundle could not be
    # normalized, retain the previous record when possible; otherwise fail
    # the sync rather than publishing a catalogue that silently omits it.
    l1014_folders = [folder for folder in root_folders if is_l1014_folder(folder["name"])]
    if l1014_folders and not any(
        any(product.get("folderId") == folder["id"] for folder in l1014_folders) for product in products
    ):
        previous_l1014 = next(
            (
                product
                for product in previous_payload.get("products", [])
                if any(product.get("folderId") == folder["id"] for folder in l1014_folders)
            ),
            None,
        )
        if previous_l1014:
            products.append(previous_l1014)
            products.sort(key=lambda product: (product["name"].lower(), product["code"]))
            payload["products"] = products
            payload["warnings"].append(
                {
                    "folder": l1014_folders[0]["name"],
                    "kind": "required-bundle-retained",
                    "error": "Fresh listing failed; the previous L1014 record was retained.",
                }
            )
        else:
            raise RuntimeError("Rosso Levanto L1014 could not be read; the previous catalogue was preserved.")
    if not products:
        raise RuntimeError("Sync returned no products; the previous catalogue was preserved.")
    if errors:
        details = "; ".join(
            f'{error.get("folder", "Unknown folder")}: {error.get("error", "Unknown error")}'
            for error in errors[:8]
        )
        suffix = "" if len(errors) <= 8 else f"; and {len(errors) - 8} more"
        raise RuntimeError(
            f"Sync failed for {len(errors)} bundle folder(s); the previous catalogue was preserved. "
            f"{details}{suffix}"
        )
    folder_ids = [product.get("folderId") for product in products]
    if any(not folder_id for folder_id in folder_ids) or len(folder_ids) != len(set(folder_ids)):
        raise RuntimeError("Sync produced missing or duplicate folder IDs; the previous catalogue was preserved.")
    for product in products:
        migration = SOURCE_MIGRATION.get(product.get("folderId"), {})
        if migration:
            product["stableFolderId"] = migration["previousFolderId"]
            if migration.get("addedAt"):
                product["addedAt"] = migration["addedAt"]
    classify(products)
    def stable_id(product):
        return product.get("stableFolderId") or product.get("folderId")
    previous_by_id={stable_id(product):product for product in previous_payload.get("products",[]) if product.get("folderId")}
    # Keep orientation checks outside lot records so cache refreshes do not count
    # as stock updates. All catalogue consumers receive the same selected file ID.
    payload["coverChecks"] = refresh_covers(products, previous_payload.get("coverChecks", {}), fetch, MAX_WORKERS)
    ledger_path = OUTPUT.with_name("first_seen.json")
    try:
        saved_dates = json.loads(ledger_path.read_text(encoding="utf-8"))["dates"]
    except FileNotFoundError:
        saved_dates = {}
    dates = merge_dates(saved_dates, catalogue_dates(previous_payload), catalogue_dates({"products": products}))
    # Unknown legacy dates stay unknown. Keep removed bundles in the ledger so
    # a later reappearance does not turn them into a new arrival.
    for product in products:
        key = stable_id(product)
        if key in dates:
            product["addedAt"] = dates[key]
        elif key not in previous_by_id and not product.get("stableFolderId"):
            product["addedAt"] = sync_timestamp
            dates[key] = sync_timestamp
    added=[product for product in products if stable_id(product) not in previous_by_id and not product.get("stableFolderId")]
    updated=[]
    unchanged=0
    for product in products:
        previous=previous_by_id.get(stable_id(product))
        if previous is None:
            continue
        current_json=json.dumps(product,ensure_ascii=False,sort_keys=True)
        previous_json=json.dumps(previous,ensure_ascii=False,sort_keys=True)
        if current_json==previous_json:unchanged+=1
        else:updated.append(product)
    missing_packing=[product for product in products if not product.get("packingList")]
    unreadable_packing=[product for product in products if product.get("packingList") and not product.get("lines")]
    missing_images=[product for product in products if not product.get("images") and not product.get("extraImages")]
    missing_area=[product for product in products if product.get("sqm") is None]
    missing_dimensions=[product for product in products if not product.get("dimensions")]
    skipped_photo_folders=sum(len(product.get("skippedPhotoFolders",[])) for product in products)
    photo_check_issues=[
        product
        for product in products
        if (
            not product.get("images")
            and not product.get("extraImages")
        )
        or product.get("photoCheck", {}).get("brokenImages")
        or product.get("skippedPhotoFolders")
    ]
    photo_coverage_notes=[
        product
        for product in products
        if product.get("photoCheck", {}).get("countMismatch")
    ]
    source_mismatch_products=[product for product in products if product.get("sourceWarnings")]
    image_mismatch_folders=[
        product.get("folderName")
        for product in products
        if product.get("photoCheck", {}).get("countMismatch")
    ]
    payload["report"]={
        "bundles":len(products),
        "added":len(added),
        "updated":len(updated),
        "unchanged":unchanged,
        "missingPackingLists":len(missing_packing),
        "unreadablePackingLists":len(unreadable_packing),
        "missingImages":len(missing_images),
        "missingAreas":len(missing_area),
        "missingDimensions":len(missing_dimensions),
        "skippedPhotoFolders":skipped_photo_folders,
        "photoCheckIssues":len(photo_check_issues),
        "photoCoverageNotes":len(photo_coverage_notes),
        "sourceMismatches":len(source_mismatch_products),
        "folderErrors":len(errors),
        "warningCount":len(warnings),
        "addedFolders":[product.get("folderName") for product in added],
        "updatedFolders":[product.get("folderName") for product in updated],
        "missingPackingListFolders":[product.get("folderName") for product in missing_packing],
        "unreadablePackingListFolders":[product.get("folderName") for product in unreadable_packing],
        "missingImageFolders":[product.get("folderName") for product in missing_images],
        "missingAreaFolders":[product.get("folderName") for product in missing_area],
        "missingDimensionFolders":[product.get("folderName") for product in missing_dimensions],
        "photoCheckIssueFolders":[product.get("folderName") for product in photo_check_issues],
        "imageMismatchFolders":image_mismatch_folders,
        "photoCoverageNoteFolders":[product.get("folderName") for product in photo_coverage_notes],
        "sourceMismatchFolders":[product.get("folderName") for product in source_mismatch_products],
    }
    sync_run = sync_run_record(payload)
    history = [sync_run] + [run for run in read_sync_history() if run.get("attemptedAt") != sync_run["attemptedAt"]]
    history = history[:SYNC_HISTORY_LIMIT]
    sync_state = {
        "status": "success",
        "attemptedAt": sync_timestamp,
        "syncedAt": sync_timestamp,
        "message": "Inventory sync completed.",
        "run": sync_run,
    }
    payload["syncHistory"] = history
    payload["syncStatus"] = sync_state
    payload["firstSeenVersion"] = 1
    temporary = OUTPUT.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    script_output = inventory_script_path()
    script_temporary = script_output.with_suffix(".js.tmp")
    script_temporary.write_text(inventory_script_contents(payload), encoding="utf-8")
    temporary.replace(OUTPUT)
    script_temporary.replace(script_output)
    write_json_atomic(ledger_path, {"version": 1, "dates": dates})
    write_json_atomic(sync_history_path(), {"runs": history})
    write_json_atomic(sync_status_path(), sync_state)
    return payload


if __name__ == "__main__":
    result = sync_inventory()
    report=result.get("report",{})
    print(
        f'Synced {len(result["products"])} bundles with {len(result["errors"])} folder errors. '
        f'Added {report.get("added",0)}, updated {report.get("updated",0)}, '
        f'{report.get("missingPackingLists",0)} without packing lists, '
        f'{report.get("missingImages",0)} without images.'
    )

