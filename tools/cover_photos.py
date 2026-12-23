"""Pick landscape slab covers during import without changing the gallery."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import time
from urllib.parse import urlencode

RECHECK_SECONDS = 7 * 24 * 60 * 60
CHECK_BUDGET_SECONDS = 90


def preview_size(file_id, fetch, *, attempts=1):
    """Read a small, bounded preview, accounting for rotation as browsers do."""
    from PIL import Image

    url = "https://drive.google.com/thumbnail?" + urlencode({"id": file_id, "sz": "w160"})
    raw = fetch(url, timeout=5, attempts=attempts, limit=256 * 1024)
    with Image.open(BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as image:
        width, height = image.size
        if image.getexif().get(274) in {5, 6, 7, 8}:
            width, height = height, width
        return width, height


def alternatives(slabs, cover_id):
    """Try nearby slab numbers, preferring the next one over the preceding one."""
    cover = next((s for s in slabs if s.get("fileId") == cover_id), {})
    number = cover.get("number") or 5

    def rank(slab):
        delta = (slab.get("number") or 5) - number
        # A lot can contain two files called 5.jpg. Try a different slab first.
        return (bool(cover) and delta == 0, abs(delta), delta < 0)

    return [s for s in sorted(slabs, key=rank) if s.get("fileId") and s["fileId"] != cover_id]


def refresh_covers(products, previous, fetch, workers):
    """Return a cache for the next sync. Only the three cover fields can change."""
    now = int(time.time())
    deadline = time.monotonic() + CHECK_BUDGET_SECONDS
    cache = {}
    if not isinstance(previous, dict):
        previous = {}

    def dimensions(file_id):
        old = previous.get(file_id)
        if not isinstance(old, dict) or not all(isinstance(old.get(k), int) and old[k] >= 0
                                                for k in ("checkedAt", "width", "height")):
            old = None
        if old and 0 <= now - old["checkedAt"] < RECHECK_SECONDS:
            return old
        if time.monotonic() >= deadline:
            return old
        try:
            width, height = preview_size(file_id, fetch)
        except Exception:
            # Drive may return a timeout, a missing file or HTML instead of a photo.
            # Never cache a failure or drop a previously verified size during an outage.
            return old
        return {"width": width, "height": height, "checkedAt": now}

    def choose(product):
        cover_id = product.get("thumbnailFileId")
        slabs = product.get("images", [])
        if not cover_id or not slabs:
            return {}
        candidates = alternatives(slabs, cover_id)
        if not candidates:
            return {}
        checked = {}

        def size(file_id):
            if file_id not in checked:
                checked[file_id] = dimensions(file_id)
            return checked[file_id]

        cover = size(cover_id)
        if cover and cover["height"] > cover["width"]:
            for slab in candidates:
                candidate = size(slab["fileId"])
                if candidate and candidate["width"] > candidate["height"]:
                    product.update(thumbnailFileId=slab["fileId"], thumbnailLabel=slab.get("label"),
                                   thumbnailSource="landscape-slab")
                    break
        return checked

    # Use the same request pacing and concurrency cap as the rest of the importer.
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for checked in pool.map(choose, products):
            cache.update((key, size) for key, size in checked.items() if size)
    return cache
