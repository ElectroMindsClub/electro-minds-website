#!/usr/bin/env python3
"""
Electro Minds Club — Social Media Synchronization Pipeline
==========================================================
Synchronizes posts, carousels, photos, and reels/videos from Instagram & Facebook
into local media storage (/public/uploads/social/) and /data/social_events.json.

Supported Engines:
  1. graph_api   : Official Meta Graph API (IG_ACCESS_TOKEN, IG_USER_ID, FB_PAGE_ID, FB_ACCESS_TOKEN)
  2. meta_export : Official Instagram & Facebook JSON/ZIP export placed in data/social-export/
  3. instaloader : Local CLI fallback using instaloader (when installed & configured)
  4. yt_dlp      : Download a single public Reel / Facebook video + thumbnail via yt-dlp
  5. auto        : Runs graph_api if tokens are configured AND meta_export if export files exist

Guarantees:
  - Preserves original media bytes verbatim (never alters, resizes, or generates placeholder photos).
  - Deduplicates by source_id (ig_<id> / fb_<id>) and merges cross-posted IG+FB events.
  - Classifies captions in English, French, and Arabic while honoring manual categoryOverrides.
"""

import argparse
import datetime
import hashlib
import json
import lzma
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT_DIR / ".env"
DATA_FILE = ROOT_DIR / "data" / "social_events.json"
EXPORT_DIR = ROOT_DIR / "data" / "social-export"
SOCIAL_UPLOAD_DIR = ROOT_DIR / "public" / "uploads" / "social"

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".m4v"}
VALID_CATEGORIES = ("official_events", "workshops", "outings", "club_life")


def load_dotenv(path: Path) -> None:
    if not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


def decode_meta_utf8(text: str) -> str:
    """Fix Meta JSON export mojibake (UTF-8 bytes escaped as Latin-1)."""
    if not text:
        return ""
    try:
        return text.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return text


def sanitize_id(raw: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "_", str(raw or "")).strip("_")
    return cleaned[:80] or hashlib.sha1(str(raw).encode("utf-8")).hexdigest()[:16]


def extract_title(caption: str, fallback: str) -> str:
    for line in (caption or "").splitlines():
        clean = re.sub(r"#\S+", "", line).strip(" -|•:*")
        if len(clean) >= 4:
            return clean[:110]
    return fallback


# ==========================================================================
# MULTILINGUAL AUTOMATIC CATEGORIZATION (EN / FR / AR)
# ==========================================================================
CATEGORY_PATTERNS = {
    "outings": [
        r"\bouting(s)?\b", r"\bsortie(s)?\b", r"\bexcursion(s)?\b",
        r"\b(field\s*)?trip(s)?\b", r"\b(industrial|scientific|technical|field)\s*visit(e|s)?\b",
        r"\bvisite\s*(industrielle|scientifique|technique)?\b",
        r"\bdelegation(s)?\b", r"\bd[eé]l[eé]gation(s)?\b",
        r"\bb[eé]ja[iï]a\b", r"\balgiers\b", r"\balger\b", r"\bs[eé]tif\b", r"\bvoyage\b",
        r"خرجة", r"زيارة", r"رحلة", r"وفد",
    ],
    "workshops": [
        r"\bweekly\s*workshop\b", r"\bworkshop(s)?\b", r"\bboot\s*camp(s)?\b",
        r"\btraining(s)?\b", r"\bformation(s)?\b", r"\batelier(s)?\b",
        r"\barduino\b", r"\besp32\b", r"\bstm32\b", r"\bc\s*programming\b",
        r"\blangage\s*c\b", r"\bpcb\b", r"\bkicad\b", r"\bsoldering\b", r"\bsoudure\b",
        r"\biot\b", r"\b(ai|artificial\s*intelligence|machine\s*learning)\b",
        r"\bdatacamp\b", r"\bpython\b", r"\bproteus\b", r"\bsolidworks\b",
        r"ورشة", r"ورشات", r"معسكر", r"تكوين", r"تدريب", r"دورة",
    ],
    "official_events": [
        r"\bopening\b", r"\bouverture\b", r"\bfestival\b", r"\bhackathon\b",
        r"\bcomp[eé]tition(s)?\b", r"\bchallenge\b", r"\bclub\s*launch\b", r"\blancement\b",
        r"\bconf[eé]rence(s)?\b", r"\bexpo(sition)?\b", r"\bopen\s*day\b",
        r"\bportes\s*ouvertes\b", r"\brecruit(ment|ing)\b", r"\brecrutement\b",
        r"\bannouncement\b", r"\bannonce\s*officielle\b", r"\bc[eé]r[eé]mon(y|ie)\b",
        r"\bmember\s*of\s*the\s*month\b", r"\bmembre\s*du\s*mois\b",
        r"\bevent\b", r"\b[eé]v[eé]nement\b", r"\bsalon\b",
        r"مسابقة", r"هاكاثون", r"افتتاح", r"تظاهرة", r"مؤتمر", r"إعلان", r"الأبواب\s*المفتوحة", r"عضو\s*الشهر",
    ],
    "club_life": [
        r"\breel(s)?\b", r"\brecap\b", r"\baftermovie\b", r"\bbehind\s*the\s*scenes\b",
        r"\bbts\b", r"\bcoulisses\b", r"\bhighlight(s)?\b", r"\bvibes\b",
        r"\bthrowback\b", r"\bmemories\b", r"كواليس", r"ملخص", r"ذكريات",
    ],
}


def classify_caption(caption: str, media_type: str = "photo") -> str:
    text = caption or ""
    scores = {k: 0 for k in VALID_CATEGORIES}
    for cat, patterns in CATEGORY_PATTERNS.items():
        for pat in patterns:
            if re.search(pat, text, flags=re.IGNORECASE):
                scores[cat] += 1

    best_cat = None
    best_score = 0
    for cat in ("outings", "workshops", "official_events", "club_life"):
        if scores[cat] > best_score:
            best_score = scores[cat]
            best_cat = cat

    return best_cat or "club_life"


# ==========================================================================
# STORAGE & CROSS-PLATFORM DEDUPLICATION
# ==========================================================================
def load_store() -> Dict[str, Any]:
    if not DATA_FILE.exists():
        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        return {
            "meta": {
                "lastSyncedAt": None,
                "lastSyncMode": None,
                "lastSyncStatus": "idle",
                "totalPosts": 0,
                "instagramAccount": os.environ.get("IG_PROFILE_URL", "https://www.instagram.com/electro_minds_club/"),
                "facebookPage": os.environ.get("FB_PAGE_URL", "https://www.facebook.com/share/1C7txz6Txc/"),
            },
            "categoryOverrides": {},
            "syncLogs": [],
            "posts": [],
        }
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def save_store(store: Dict[str, Any]) -> None:
    store["posts"].sort(key=lambda p: (p.get("date") or "", p.get("timestamp") or ""), reverse=True)
    store["meta"]["totalPosts"] = len(store["posts"])
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(store, indent=2, ensure_ascii=False), encoding="utf-8")


def normalize_tokens(text: str) -> set:
    cleaned = re.sub(r"https?://\S+|[^\w\u0600-\u06FF\s]", " ", (text or "").lower())
    return {w for w in cleaned.split() if len(w) >= 3}


def caption_similarity(a: str, b: str) -> float:
    ta = normalize_tokens(a)
    tb = normalize_tokens(b)
    if not ta or not tb:
        return 0.0
    inter = len(ta & tb)
    union = len(ta | tb)
    return inter / union if union else 0.0


def dates_within_days(d1: str, d2: str, max_days: int = 2) -> bool:
    try:
        dt1 = datetime.date.fromisoformat((d1 or "")[:10])
        dt2 = datetime.date.fromisoformat((d2 or "")[:10])
        return abs((dt1 - dt2).days) <= max_days
    except ValueError:
        return False


def upsert_post(store: Dict[str, Any], incoming: Dict[str, Any], stats: Dict[str, int]) -> None:
    """Insert or incrementally update post; deduplicate exact source_id and cross-platform duplicates."""
    if not incoming.get("local_media_paths"):
        stats["skipped"] += 1
        return

    overrides = store.setdefault("categoryOverrides", {})
    source_id = incoming["source_id"]
    auto_cat = classify_caption(incoming.get("caption", ""), incoming.get("media_type", "photo"))
    incoming["auto_category"] = auto_cat
    incoming["category"] = overrides.get(source_id, auto_cat)

    posts = store["posts"]

    # 1. Exact source_id match (primary or secondary)
    for existing in posts:
        secondary_ids = [s.get("source_id") for s in existing.get("secondary_sources", [])]
        if existing["source_id"] == source_id or source_id in secondary_ids:
            # Preserve manual override, add any newly cached media paths
            for p in incoming["local_media_paths"]:
                if p not in existing["local_media_paths"]:
                    existing["local_media_paths"].append(p)
            if not existing.get("thumbnail_path") and incoming.get("thumbnail_path"):
                existing["thumbnail_path"] = incoming["thumbnail_path"]
            if incoming.get("caption") and len(incoming["caption"]) > len(existing.get("caption", "")):
                existing["caption"] = incoming["caption"]
                existing["title"] = extract_title(incoming["caption"], existing["title"])
            existing["auto_category"] = classify_caption(existing.get("caption", ""), existing.get("media_type", "photo"))
            existing["category"] = overrides.get(existing["source_id"], existing["auto_category"])
            stats["updated"] += 1
            return

    # 2. Cross-platform duplicate detection (Instagram <-> Facebook same event within 2 days)
    for existing in posts:
        if existing["platform"] != incoming["platform"] and existing["platform"] != "both":
            if dates_within_days(existing.get("date", ""), incoming.get("date", ""), max_days=2):
                sim = caption_similarity(existing.get("caption", ""), incoming.get("caption", ""))
                if sim >= 0.45:
                    existing.setdefault("secondary_sources", []).append({
                        "source_id": source_id,
                        "platform": incoming["platform"],
                        "original_url": incoming.get("original_url", ""),
                        "date": incoming.get("date", ""),
                    })
                    existing["platform"] = "both"
                    for p in incoming["local_media_paths"]:
                        if p not in existing["local_media_paths"]:
                            existing["local_media_paths"].append(p)
                    if len(existing["local_media_paths"]) > 1 and existing["media_type"] == "photo":
                        existing["media_type"] = "carousel"
                    stats["merged"] += 1
                    return

    incoming.setdefault("secondary_sources", [])
    posts.append(incoming)
    stats["added"] += 1


# ==========================================================================
# BYTE-FOR-BYTE MEDIA DOWNLOAD & CACHING (NEVER ALTERS PHOTOS)
# ==========================================================================
def infer_extension(url: str, content_type: str = "", default_ext: str = ".jpg") -> str:
    parsed_path = urllib.parse.urlparse(url).path
    ext = Path(parsed_path).suffix.lower()
    if ext in IMAGE_EXTS or ext in VIDEO_EXTS:
        return ext
    ct = (content_type or "").lower()
    if "mp4" in ct or "video" in ct:
        return ".mp4"
    if "png" in ct:
        return ".png"
    if "webp" in ct:
        return ".webp"
    if "gif" in ct:
        return ".gif"
    return default_ext


def download_media_verbatim(url: str, dest_dir: Path, base_name: str, default_ext: str = ".jpg") -> Optional[str]:
    if not url:
        return None
    dest_dir.mkdir(parents=True, exist_ok=True)

    # Check if already cached with any valid extension
    for ext in list(IMAGE_EXTS) + list(VIDEO_EXTS):
        candidate = dest_dir / f"{base_name}{ext}"
        if candidate.exists() and candidate.stat().st_size > 0:
            rel = candidate.relative_to(ROOT_DIR / "public").as_posix()
            return f"/{rel}"

    req = urllib.request.Request(url, headers={"User-Agent": "ElectroMindsClub-Sync/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            ct = resp.headers.get("Content-Type", "")
            ext = infer_extension(url, ct, default_ext)
            dest_file = dest_dir / f"{base_name}{ext}"
            with dest_file.open("wb") as out:
                shutil.copyfileobj(resp, out)
            if dest_file.stat().st_size == 0:
                dest_file.unlink(missing_ok=True)
                return None
            rel = dest_file.relative_to(ROOT_DIR / "public").as_posix()
            return f"/{rel}"
    except Exception:
        return None


def copy_local_media_verbatim(src: Path, dest_dir: Path, base_name: str) -> Optional[str]:
    if not src.exists() or not src.is_file():
        return None
    ext = src.suffix.lower()
    if ext not in IMAGE_EXTS and ext not in VIDEO_EXTS:
        return None
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_file = dest_dir / f"{base_name}{ext}"
    if not dest_file.exists():
        shutil.copy2(src, dest_file)
    rel = dest_file.relative_to(ROOT_DIR / "public").as_posix()
    return f"/{rel}"


# ==========================================================================
# ENGINE 1: OFFICIAL META GRAPH API (INSTAGRAM + FACEBOOK)
# ==========================================================================
def graph_get_json(url: str) -> Dict[str, Any]:
    req = urllib.request.Request(url, headers={"User-Agent": "ElectroMindsClub-GraphSync/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def sync_instagram_graph_api(store: Dict[str, Any], stats: Dict[str, int], errors: List[str], limit: int = 200) -> None:
    ig_user_id = os.environ.get("IG_USER_ID", "").strip()
    ig_token = os.environ.get("IG_ACCESS_TOKEN", "").strip()
    version = os.environ.get("META_GRAPH_VERSION", "v21.0").strip()
    if not ig_user_id or not ig_token:
        return

    fields = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{id,media_type,media_url,thumbnail_url}"
    next_url = (
        f"https://graph.facebook.com/{version}/{urllib.parse.quote(ig_user_id)}/media"
        f"?fields={urllib.parse.quote(fields)}&limit=50&access_token={urllib.parse.quote(ig_token)}"
    )

    fetched = 0
    while next_url and fetched < limit:
        try:
            payload = graph_get_json(next_url)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")
            errors.append(f"Instagram Graph API HTTP {e.code}: {body[:240]}")
            break
        except Exception as e:
            errors.append(f"Instagram Graph API error: {e}")
            break

        for item in payload.get("data", []):
            fetched += 1
            stats["fetched"] += 1
            post_id = sanitize_id(item.get("id", ""))
            source_id = f"ig_{post_id}"
            dest_dir = SOCIAL_UPLOAD_DIR / "instagram" / post_id

            raw_type = (item.get("media_type") or "IMAGE").upper()
            caption = (item.get("caption") or "").strip()
            ts = item.get("timestamp") or datetime.datetime.now(datetime.timezone.utc).isoformat()
            date_str = ts[:10]

            local_paths: List[str] = []
            thumb_path: Optional[str] = None

            if raw_type == "CAROUSEL_ALBUM":
                media_type = "carousel"
                children = item.get("children", {}).get("data", [])
                for idx, child in enumerate(children, start=1):
                    c_type = (child.get("media_type") or "IMAGE").upper()
                    default_ext = ".mp4" if c_type == "VIDEO" else ".jpg"
                    saved = download_media_verbatim(child.get("media_url", ""), dest_dir, f"slide_{idx:02d}", default_ext)
                    if saved:
                        local_paths.append(saved)
                    if c_type == "VIDEO" and not thumb_path and child.get("thumbnail_url"):
                        thumb_path = download_media_verbatim(child["thumbnail_url"], dest_dir, f"thumb_{idx:02d}", ".jpg")
            elif raw_type == "VIDEO":
                media_type = "reel"
                saved = download_media_verbatim(item.get("media_url", ""), dest_dir, "reel", ".mp4")
                if saved:
                    local_paths.append(saved)
                if item.get("thumbnail_url"):
                    thumb_path = download_media_verbatim(item["thumbnail_url"], dest_dir, "thumbnail", ".jpg")
            else:
                media_type = "photo"
                saved = download_media_verbatim(item.get("media_url", ""), dest_dir, "photo_01", ".jpg")
                if saved:
                    local_paths.append(saved)

            upsert_post(store, {
                "source_id": source_id,
                "platform": "instagram",
                "media_type": media_type,
                "local_media_paths": local_paths,
                "thumbnail_path": thumb_path,
                "title": extract_title(caption, f"Instagram Post ({date_str})"),
                "caption": caption,
                "date": date_str,
                "timestamp": ts,
                "original_url": item.get("permalink") or os.environ.get("IG_PROFILE_URL", "https://www.instagram.com/electro_minds_club/"),
                "sync_engine": "graph_api",
            }, stats)

            if fetched >= limit:
                break

        next_url = payload.get("paging", {}).get("next")


def sync_facebook_graph_api(store: Dict[str, Any], stats: Dict[str, int], errors: List[str], limit: int = 200) -> None:
    fb_page_id = os.environ.get("FB_PAGE_ID", "").strip()
    fb_token = os.environ.get("FB_ACCESS_TOKEN", "").strip()
    version = os.environ.get("META_GRAPH_VERSION", "v21.0").strip()
    if not fb_page_id or not fb_token:
        return

    fields = "id,message,created_time,permalink_url,attachments{media_type,media,url,subattachments{media_type,media,url}}"
    next_url = (
        f"https://graph.facebook.com/{version}/{urllib.parse.quote(fb_page_id)}/posts"
        f"?fields={urllib.parse.quote(fields)}&limit=50&access_token={urllib.parse.quote(fb_token)}"
    )

    fetched = 0
    while next_url and fetched < limit:
        try:
            payload = graph_get_json(next_url)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")
            errors.append(f"Facebook Graph API HTTP {e.code}: {body[:240]}")
            break
        except Exception as e:
            errors.append(f"Facebook Graph API error: {e}")
            break

        for item in payload.get("data", []):
            fetched += 1
            stats["fetched"] += 1
            post_id = sanitize_id(item.get("id", ""))
            source_id = f"fb_{post_id}"
            dest_dir = SOCIAL_UPLOAD_DIR / "facebook" / post_id

            caption = (item.get("message") or "").strip()
            ts = item.get("created_time") or datetime.datetime.now(datetime.timezone.utc).isoformat()
            date_str = ts[:10]

            local_paths: List[str] = []
            thumb_path: Optional[str] = None
            is_video = False

            attachments = item.get("attachments", {}).get("data", [])
            slide_idx = 0
            for att in attachments:
                att_type = (att.get("media_type") or "").lower()
                sub = att.get("subattachments", {}).get("data", [])
                targets = sub if sub else [att]
                for target in targets:
                    t_type = (target.get("media_type") or att_type).lower()
                    media_obj = target.get("media") or {}
                    src_video = media_obj.get("source")
                    src_img = (media_obj.get("image") or {}).get("src")
                    slide_idx += 1
                    if "video" in t_type and src_video:
                        is_video = True
                        saved = download_media_verbatim(src_video, dest_dir, f"video_{slide_idx:02d}", ".mp4")
                        if saved:
                            local_paths.append(saved)
                        if src_img and not thumb_path:
                            thumb_path = download_media_verbatim(src_img, dest_dir, "thumbnail", ".jpg")
                    elif src_img:
                        saved = download_media_verbatim(src_img, dest_dir, f"photo_{slide_idx:02d}", ".jpg")
                        if saved:
                            local_paths.append(saved)

            if not local_paths:
                stats["skipped"] += 1
                continue

            media_type = "reel" if is_video else ("carousel" if len(local_paths) > 1 else "photo")
            upsert_post(store, {
                "source_id": source_id,
                "platform": "facebook",
                "media_type": media_type,
                "local_media_paths": local_paths,
                "thumbnail_path": thumb_path,
                "title": extract_title(caption, f"Facebook Post ({date_str})"),
                "caption": caption,
                "date": date_str,
                "timestamp": ts,
                "original_url": item.get("permalink_url") or os.environ.get("FB_PAGE_URL", "https://www.facebook.com/share/1C7txz6Txc/"),
                "sync_engine": "graph_api",
            }, stats)

            if fetched >= limit:
                break

        next_url = payload.get("paging", {}).get("next")


# ==========================================================================
# ENGINE 2: LOCAL FALLBACK — OFFICIAL META JSON / ZIP EXPORT PARSER
# ==========================================================================
def safe_extract_zip(zip_path: Path, target_dir: Path) -> None:
    target_dir.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, "r") as zf:
        for member in zf.infolist():
            dest = (target_dir / member.filename).resolve()
            if not str(dest).startswith(str(target_dir.resolve())):
                continue
            zf.extract(member, target_dir)


def resolve_export_media(base_roots: List[Path], uri: str) -> Optional[Path]:
    if not uri:
        return None
    norm = uri.lstrip("/\\")
    for root in base_roots:
        candidate = root / norm
        if candidate.exists() and candidate.is_file():
            return candidate
    # Fallback filename search inside export roots
    fname = Path(norm).name
    for root in base_roots:
        matches = list(root.rglob(fname))
        if matches:
            return matches[0]
    return None


def sync_meta_export(store: Dict[str, Any], stats: Dict[str, int], errors: List[str]) -> None:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    # Extract any ZIP archives inside data/social-export/
    extracted_root = EXPORT_DIR / "_extracted"
    for zpath in EXPORT_DIR.glob("*.zip"):
        out_dir = extracted_root / sanitize_id(zpath.stem)
        if not out_dir.exists():
            try:
                safe_extract_zip(zpath, out_dir)
            except Exception as e:
                errors.append(f"ZIP extract failed ({zpath.name}): {e}")

    # Collect possible export root folders
    search_roots = [EXPORT_DIR]
    if extracted_root.exists():
        search_roots.extend([p for p in extracted_root.iterdir() if p.is_dir()])
    for child in EXPORT_DIR.iterdir():
        if child.is_dir() and child.name != "_extracted":
            search_roots.append(child)

    # Discover Instagram & Facebook JSON post files
    ig_json_files: List[Path] = []
    fb_json_files: List[Path] = []

    for jp in EXPORT_DIR.rglob("*.json"):
        name = jp.name.lower()
        if re.match(r"posts_\d+\.json$", name) or name in {"reels.json", "content.json"}:
            ig_json_files.append(jp)
        elif re.match(r"your_posts_\d+\.json$", name) or name in {"your_posts__check_ins__photos_and_videos_1.json", "posts_and_comments.json"}:
            fb_json_files.append(jp)

    ig_profile_url = os.environ.get("IG_PROFILE_URL", "https://www.instagram.com/electro_minds_club/")
    fb_page_url = os.environ.get("FB_PAGE_URL", "https://www.facebook.com/share/1C7txz6Txc/")

    # Parse Instagram Exports
    for jp in ig_json_files:
        try:
            raw = json.loads(jp.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"Invalid Instagram JSON {jp.name}: {e}")
            continue

        entries = raw if isinstance(raw, list) else raw.get("ig_reels_media") or raw.get("ig_other_media") or []
        is_reels_file = "reel" in jp.name.lower()

        for idx, entry in enumerate(entries):
            stats["fetched"] += 1
            media_items = entry.get("media") if isinstance(entry.get("media"), list) else [entry]
            caption_raw = entry.get("title") or (media_items[0].get("title") if media_items else "") or ""
            caption = decode_meta_utf8(caption_raw).strip()
            ts_unix = entry.get("creation_timestamp") or (media_items[0].get("creation_timestamp") if media_items else None)
            dt = datetime.datetime.fromtimestamp(int(ts_unix), tz=datetime.timezone.utc) if ts_unix else datetime.datetime.now(datetime.timezone.utc)
            date_str = dt.strftime("%Y-%m-%d")

            first_uri = media_items[0].get("uri", "") if media_items else ""
            stable_key = hashlib.sha1(f"{date_str}|{first_uri}|{caption[:80]}".encode("utf-8")).hexdigest()[:14]
            source_id = f"ig_{stable_key}"
            dest_dir = SOCIAL_UPLOAD_DIR / "instagram" / stable_key

            local_paths: List[str] = []
            has_video = is_reels_file
            for m_idx, m in enumerate(media_items, start=1):
                src_file = resolve_export_media([jp.parent.parent, jp.parent] + search_roots, m.get("uri", ""))
                if not src_file:
                    continue
                if src_file.suffix.lower() in VIDEO_EXTS:
                    has_video = True
                saved = copy_local_media_verbatim(src_file, dest_dir, f"media_{m_idx:02d}")
                if saved:
                    local_paths.append(saved)

            if not local_paths:
                stats["skipped"] += 1
                continue

            media_type = "reel" if has_video and len(local_paths) == 1 else ("carousel" if len(local_paths) > 1 else "photo")
            upsert_post(store, {
                "source_id": source_id,
                "platform": "instagram",
                "media_type": media_type,
                "local_media_paths": local_paths,
                "thumbnail_path": None,
                "title": extract_title(caption, f"Instagram Post ({date_str})"),
                "caption": caption,
                "date": date_str,
                "timestamp": dt.isoformat(),
                "original_url": ig_profile_url,
                "sync_engine": "meta_export",
            }, stats)

    # Parse Facebook Exports
    for jp in fb_json_files:
        try:
            raw = json.loads(jp.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"Invalid Facebook JSON {jp.name}: {e}")
            continue

        entries = raw if isinstance(raw, list) else raw.get("status_updates") or []
        for entry in entries:
            stats["fetched"] += 1
            ts_unix = entry.get("timestamp")
            dt = datetime.datetime.fromtimestamp(int(ts_unix), tz=datetime.timezone.utc) if ts_unix else datetime.datetime.now(datetime.timezone.utc)
            date_str = dt.strftime("%Y-%m-%d")

            caption_parts = []
            for d in entry.get("data", []):
                if isinstance(d, dict) and d.get("post"):
                    caption_parts.append(decode_meta_utf8(d["post"]))
            if not caption_parts and entry.get("title"):
                caption_parts.append(decode_meta_utf8(entry["title"]))
            caption = "\n".join(caption_parts).strip()

            uris: List[str] = []
            for att in entry.get("attachments", []):
                for d in att.get("data", []):
                    media = d.get("media") if isinstance(d, dict) else None
                    if isinstance(media, dict) and media.get("uri"):
                        uris.append(media["uri"])
                        if not caption and media.get("description"):
                            caption = decode_meta_utf8(media["description"]).strip()

            if not uris:
                stats["skipped"] += 1
                continue

            stable_key = hashlib.sha1(f"{date_str}|{uris[0]}|{caption[:80]}".encode("utf-8")).hexdigest()[:14]
            source_id = f"fb_{stable_key}"
            dest_dir = SOCIAL_UPLOAD_DIR / "facebook" / stable_key

            local_paths = []
            has_video = False
            for m_idx, uri in enumerate(uris, start=1):
                src_file = resolve_export_media([jp.parent.parent, jp.parent] + search_roots, uri)
                if not src_file:
                    continue
                if src_file.suffix.lower() in VIDEO_EXTS:
                    has_video = True
                saved = copy_local_media_verbatim(src_file, dest_dir, f"media_{m_idx:02d}")
                if saved:
                    local_paths.append(saved)

            if not local_paths:
                stats["skipped"] += 1
                continue

            media_type = "reel" if has_video and len(local_paths) == 1 else ("carousel" if len(local_paths) > 1 else "photo")
            upsert_post(store, {
                "source_id": source_id,
                "platform": "facebook",
                "media_type": media_type,
                "local_media_paths": local_paths,
                "thumbnail_path": None,
                "title": extract_title(caption, f"Facebook Post ({date_str})"),
                "caption": caption,
                "date": date_str,
                "timestamp": dt.isoformat(),
                "original_url": fb_page_url,
                "sync_engine": "meta_export",
            }, stats)


# ==========================================================================
# ENGINE 3: LOCAL CLI FALLBACK — INSTALOADER & YT-DLP
# ==========================================================================
def sync_instaloader(store: Dict[str, Any], stats: Dict[str, int], errors: List[str], max_count: int = 50) -> None:
    exe = shutil.which("instaloader")
    if not exe:
        errors.append("instaloader CLI is not installed. Run: pip install -r scripts/requirements.txt")
        return

    username = os.environ.get("IG_USERNAME", "electro_minds_club").strip()
    tmp_dir = SOCIAL_UPLOAD_DIR / "tmp" / "instaloader"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        exe,
        "--dirname-pattern", str(tmp_dir),
        "--filename-pattern", "{date_utc}_{shortcode}",
        "--no-profile-pic",
        "--no-compress-json",
        "--count", str(max_count),
    ]
    login = os.environ.get("INSTALOADER_LOGIN", "").strip()
    session_file = os.environ.get("INSTALOADER_SESSION_FILE", "").strip()
    if login:
        cmd.extend(["--login", login])
    if session_file:
        cmd.extend(["--sessionfile", session_file])
    cmd.append(username)

    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if proc.returncode != 0:
        msg = (proc.stderr or proc.stdout or "instaloader exited with error").strip()
        errors.append(f"instaloader failed (Instagram may require an authenticated session): {msg[:300]}")
        return

    # Group downloaded files by prefix ({date_utc}_{shortcode})
    grouped: Dict[str, Dict[str, Any]] = {}
    for f in sorted(tmp_dir.iterdir()):
        if not f.is_file():
            continue
        m = re.match(r"^(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_UTC_[^_]+?)(?:_(\d+))?(\.[^.]+(?:\.xz)?)$", f.name)
        if not m:
            continue
        prefix, _slide, ext = m.group(1), m.group(2), m.group(3).lower()
        bucket = grouped.setdefault(prefix, {"media": [], "txt": None, "json": None})
        if ext in IMAGE_EXTS or ext in VIDEO_EXTS:
            bucket["media"].append(f)
        elif ext == ".txt":
            bucket["txt"] = f
        elif ext in {".json", ".json.xz"}:
            bucket["json"] = f

    for prefix, bucket in grouped.items():
        stats["fetched"] += 1
        shortcode = prefix.split("_UTC_")[-1]
        date_str = prefix[:10]
        caption = bucket["txt"].read_text(encoding="utf-8", errors="ignore").strip() if bucket["txt"] else ""
        ts = f"{date_str}T12:00:00+00:00"

        if bucket["json"]:
            try:
                raw_json = (
                    lzma.open(bucket["json"], "rt", encoding="utf-8").read()
                    if bucket["json"].name.endswith(".xz")
                    else bucket["json"].read_text(encoding="utf-8")
                )
                meta = json.loads(raw_json).get("node", {})
                if meta.get("taken_at_timestamp"):
                    ts = datetime.datetime.fromtimestamp(int(meta["taken_at_timestamp"]), tz=datetime.timezone.utc).isoformat()
                    date_str = ts[:10]
            except Exception:
                pass

        dest_dir = SOCIAL_UPLOAD_DIR / "instagram" / sanitize_id(shortcode)
        videos = [f for f in bucket["media"] if f.suffix.lower() in VIDEO_EXTS]
        images = [f for f in bucket["media"] if f.suffix.lower() in IMAGE_EXTS]

        local_paths: List[str] = []
        thumb_path: Optional[str] = None
        if videos and len(videos) == 1 and len(images) <= 1:
            media_type = "reel"
            saved_v = copy_local_media_verbatim(videos[0], dest_dir, "reel")
            if saved_v:
                local_paths.append(saved_v)
            if images:
                thumb_path = copy_local_media_verbatim(images[0], dest_dir, "thumbnail")
        else:
            for idx, mf in enumerate(bucket["media"], start=1):
                saved = copy_local_media_verbatim(mf, dest_dir, f"slide_{idx:02d}")
                if saved:
                    local_paths.append(saved)
            media_type = "carousel" if len(local_paths) > 1 else "photo"

        upsert_post(store, {
            "source_id": f"ig_{sanitize_id(shortcode)}",
            "platform": "instagram",
            "media_type": media_type,
            "local_media_paths": local_paths,
            "thumbnail_path": thumb_path,
            "title": extract_title(caption, f"Instagram Post ({date_str})"),
            "caption": caption,
            "date": date_str,
            "timestamp": ts,
            "original_url": f"https://www.instagram.com/p/{shortcode}/",
            "sync_engine": "instaloader",
        }, stats)


def sync_yt_dlp_single(store: Dict[str, Any], url: str, stats: Dict[str, int], errors: List[str]) -> None:
    exe = shutil.which("yt-dlp")
    if not exe:
        errors.append("yt-dlp CLI is not installed. Run: pip install -r scripts/requirements.txt")
        return
    if not url:
        errors.append("yt_dlp mode requires --url <reel_or_video_url>.")
        return

    platform = "facebook" if "facebook.com" in url.lower() or "fb.watch" in url.lower() else "instagram"
    vid_key = hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    dest_dir = SOCIAL_UPLOAD_DIR / platform / vid_key
    dest_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        exe,
        "--write-info-json",
        "--write-thumbnail",
        "--convert-thumbnails", "jpg",
        "-f", "best[ext=mp4]/best",
        "-o", str(dest_dir / "reel.%(ext)s"),
        url,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    if proc.returncode != 0:
        errors.append(f"yt-dlp failed: {(proc.stderr or proc.stdout)[:260]}")
        return

    stats["fetched"] += 1
    info_files = list(dest_dir.glob("*.info.json"))
    info = json.loads(info_files[0].read_text(encoding="utf-8")) if info_files else {}
    caption = (info.get("description") or info.get("title") or "").strip()
    upload_date = info.get("upload_date")
    date_str = f"{upload_date[:4]}-{upload_date[4:6]}-{upload_date[6:8]}" if upload_date and len(upload_date) == 8 else datetime.date.today().isoformat()

    video_files = [f for f in dest_dir.iterdir() if f.suffix.lower() in VIDEO_EXTS]
    thumb_files = [f for f in dest_dir.iterdir() if f.suffix.lower() in IMAGE_EXTS]
    if not video_files:
        errors.append("yt-dlp completed but no video file was produced.")
        return

    rel_video = f"/{video_files[0].relative_to(ROOT_DIR / 'public').as_posix()}"
    rel_thumb = f"/{thumb_files[0].relative_to(ROOT_DIR / 'public').as_posix()}" if thumb_files else None

    upsert_post(store, {
        "source_id": f"{'fb' if platform == 'facebook' else 'ig'}_{sanitize_id(info.get('id') or vid_key)}",
        "platform": platform,
        "media_type": "reel",
        "local_media_paths": [rel_video],
        "thumbnail_path": rel_thumb,
        "title": extract_title(caption, f"{platform.title()} Reel ({date_str})"),
        "caption": caption,
        "date": date_str,
        "timestamp": f"{date_str}T12:00:00+00:00",
        "original_url": url,
        "sync_engine": "yt_dlp",
    }, stats)


# ==========================================================================
# MAIN CLI ENTRYPOINT
# ==========================================================================
def main() -> int:
    load_dotenv(ENV_FILE)

    parser = argparse.ArgumentParser(description="Electro Minds Club Social Media Sync Pipeline")
    parser.add_argument("--mode", choices=["auto", "graph_api", "meta_export", "instaloader", "yt_dlp"], default=os.environ.get("SOCIAL_SYNC_ENGINE", "auto"))
    parser.add_argument("--limit", type=int, default=200, help="Max posts per platform")
    parser.add_argument("--url", type=str, default="", help="Single Reel/Video URL for --mode yt_dlp")
    args = parser.parse_args()

    store = load_store()
    stats = {"fetched": 0, "added": 0, "updated": 0, "merged": 0, "skipped": 0}
    errors: List[str] = []
    engines_used: List[str] = []

    has_ig_token = bool(os.environ.get("IG_USER_ID") and os.environ.get("IG_ACCESS_TOKEN"))
    has_fb_token = bool(os.environ.get("FB_PAGE_ID") and os.environ.get("FB_ACCESS_TOKEN"))

    if args.mode in ("auto", "graph_api"):
        if has_ig_token:
            engines_used.append("instagram_graph_api")
            sync_instagram_graph_api(store, stats, errors, limit=args.limit)
        if has_fb_token:
            engines_used.append("facebook_graph_api")
            sync_facebook_graph_api(store, stats, errors, limit=args.limit)
        if args.mode == "graph_api" and not has_ig_token and not has_fb_token:
            errors.append("Meta Graph API tokens are not configured in .env (set IG_USER_ID + IG_ACCESS_TOKEN and/or FB_PAGE_ID + FB_ACCESS_TOKEN).")

    if args.mode in ("auto", "meta_export"):
        engines_used.append("meta_export")
        sync_meta_export(store, stats, errors)

    if args.mode == "instaloader":
        engines_used.append("instaloader")
        sync_instaloader(store, stats, errors, max_count=args.limit)

    if args.mode == "yt_dlp":
        engines_used.append("yt_dlp")
        sync_yt_dlp_single(store, args.url, stats, errors)

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    status = "error" if errors and stats["added"] == 0 and stats["updated"] == 0 else ("partial" if errors else "success")

    log_entry = {
        "id": f"sync-{int(datetime.datetime.now().timestamp())}",
        "timestamp": now_iso,
        "mode": args.mode,
        "enginesUsed": engines_used,
        "status": status,
        "fetched": stats["fetched"],
        "added": stats["added"],
        "updated": stats["updated"],
        "merged": stats["merged"],
        "skipped": stats["skipped"],
        "errors": errors,
    }

    store["meta"]["lastSyncedAt"] = now_iso
    store["meta"]["lastSyncMode"] = args.mode
    store["meta"]["lastSyncStatus"] = status
    store.setdefault("syncLogs", []).insert(0, log_entry)
    store["syncLogs"] = store["syncLogs"][:40]

    save_store(store)
    print(json.dumps(log_entry, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
