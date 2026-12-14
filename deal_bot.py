"""
Priceova Automated Deals Bot
----------------------------
يسحب عروضاً جديدة من خلاصات RSS، يعالجها عبر Gemini API (عند توفر GEMINI_API_KEY)
أو عبر محلل محلي بديل (Fallback)، ثم يحدث ملف /deals.json بشكل آمن دون تكرار.
"""

from __future__ import annotations

import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any
from urllib.parse import urlparse, urlunparse

import feedparser
import requests

# ============================================================================
# إعدادات خلاصات RSS (يمكنك تعديلها أو إضافة خلاصات جديدة بسهولة هنا)
# ============================================================================
RSS_FEEDS: list[dict[str, str]] = [
    {
        "name": "Slickdeals Frontpage",
        "url": "https://slickdeals.net/newsearch.php?mode=frontpage&searcharea=deals&searchin=first&rss=1",
        "default_region": "usa",
        "default_currency": "USD",
    },
    {
        "name": "Slickdeals Tech",
        "url": "https://slickdeals.net/newsearch.php?mode=popdeals&searcharea=deals&searchin=first&q=laptop+OR+headphones+OR+monitor&rss=1",
        "default_region": "usa",
        "default_currency": "USD",
    },
]

MAX_DEALS_PER_FEED = 10
MAX_TOTAL_DEALS_IN_FILE = 100
REQUEST_TIMEOUT_SECONDS = 15
GEMINI_MODEL = "gemini-2.5-flash"

VALID_CATEGORIES = ("electronics", "fashion", "travel", "software")
VALID_REGIONS = ("all", "gulf", "europe", "usa")
VALID_CURRENCIES = ("USD", "EUR", "SAR")

DEALS_JSON_PATH = Path(__file__).resolve().parent / "deals.json"

CATEGORY_FALLBACK_IMAGES = {
    "electronics": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    "fashion": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    "travel": "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80",
    "software": "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80",
}

CATEGORY_KEYWORDS = {
    "electronics": (
        "laptop", "macbook", "ipad", "iphone", "samsung", "sony", "headphone",
        "earbuds", "airpods", "monitor", "tv", "ssd", "gpu", "keyboard",
        "mouse", "watch", "camera", "speaker", "router", "tablet", "pc",
    ),
    "fashion": (
        "shoe", "sneaker", "adidas", "nike", "jacket", "coat", "hoodie",
        "shirt", "jeans", "apparel", "bag", "backpack", "sunglasses", "clothing",
    ),
    "travel": (
        "flight", "hotel", "airline", "booking", "esim", "airalo", "luggage",
        "resort", "travel", "ticket", "car rental",
    ),
    "software": (
        "vpn", "nordvpn", "adobe", "microsoft", "office", "antivirus",
        "subscription", "cloud", "license", "software", "saas", "app", "udemy",
    ),
}

KNOWN_STORES = (
    "Amazon", "Best Buy", "Walmart", "Target", "Newegg", "B&H",
    "Noon", "Zalando", "MediaMarkt", "Adobe", "NordVPN", "Booking.com",
    "Macy's", "Nike", "Adidas", "Apple", "eBay", "Dell", "Lenovo",
)


def strip_html(text: str) -> str:
    """إزالة وسوم HTML والمسافات الزائدة من نصوص RSS."""
    clean = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", clean).strip()


def normalize_url(url: str) -> str:
    """توحيد صيغة الرابط للمقارنة ومنع التكرار."""
    if not url:
        return ""
    parsed = urlparse(url.strip())
    clean_path = parsed.path.rstrip("/")
    return urlunparse((parsed.scheme.lower(), parsed.netloc.lower(), clean_path, "", parsed.query, ""))


def normalize_title(title: str) -> str:
    """توحيد صيغة العنوان للمقارنة."""
    return re.sub(r"\s+", " ", (title or "").strip().lower())


def load_existing_deals(path: Path) -> list[dict[str, Any]]:
    """قراءة العروض الحالية من deals.json أو إنشاء ملف فارغ إذا لم يكن موجوداً."""
    if not path.exists():
        save_deals_atomically(path, [])
        return []

    try:
        raw = path.read_text(encoding="utf-8").strip()
        if not raw:
            return []
        data = json.loads(raw)
        if isinstance(data, list):
            return [item for item in data if isinstance(item, dict)]
    except (json.JSONDecodeError, OSError) as exc:
        print(f"⚠️ تعذر قراءة {path.name} ({exc}) — سيتم البدء بقائمة جديدة.")

    return []


def save_deals_atomically(path: Path, deals: list[dict[str, Any]]) -> None:
    """حفظ deals.json بشكل ذري وآمن للحفاظ على صحة صيغة JSON."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".deals_", suffix=".tmp", dir=str(path.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(deals, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp_path, path)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def fetch_feed_entries(feed_url: str) -> list[dict[str, Any]]:
    """جلب عناصر خلاصة RSS مع ترويسة User-Agent واضحة."""
    headers = {
        "User-Agent": "PriceovaDealBot/1.0 (+https://github.com/priceova)"
    }
    response = requests.get(feed_url, headers=headers, timeout=REQUEST_TIMEOUT_SECONDS)
    response.raise_for_status()
    parsed = feedparser.parse(response.content)
    return list(parsed.entries[:MAX_DEALS_PER_FEED])


def extract_image_from_entry(entry: dict[str, Any], category: str) -> str:
    """استخراج رابط الصورة من RSS إن وجد، وإلا استخدام صورة فئة افتراضية."""
    media_content = entry.get("media_content") or []
    for item in media_content:
        url = item.get("url") if isinstance(item, dict) else None
        if url and url.startswith(("http://", "https://")):
            return url

    media_thumb = entry.get("media_thumbnail") or []
    for item in media_thumb:
        url = item.get("url") if isinstance(item, dict) else None
        if url and url.startswith(("http://", "https://")):
            return url

    summary_html = entry.get("summary", "") or ""
    img_match = re.search(r'<img[^>]+src=["\'](https?://[^"\']+)["\']', summary_html, re.IGNORECASE)
    if img_match:
        return img_match.group(1)

    return CATEGORY_FALLBACK_IMAGES.get(category, CATEGORY_FALLBACK_IMAGES["electronics"])


def infer_category(text: str) -> str:
    """تحديد الفئة تلقائياً بناءً على الكلمات المفتاحية."""
    lowered = text.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in lowered for kw in keywords):
            return category
    return "electronics"


def infer_region(text: str, default_region: str) -> str:
    """تحديد المنطقة المستهدفة من النص أو استخدام القيمة الافتراضية للخلاصة."""
    lowered = text.lower()
    if any(k in lowered for k in ("noon", "saudi", "uae", "dubai", "riyadh", "sar", "aed")):
        return "gulf"
    if any(k in lowered for k in ("amazon.de", "amazon.co.uk", "zalando", "mediamarkt", "eur", "€")):
        return "europe"
    if any(k in lowered for k in ("vpn", "adobe", "software", "worldwide", "global")):
        return "all"
    return default_region if default_region in VALID_REGIONS else "usa"


def infer_store(text: str, link: str) -> str:
    """استخراج اسم المتجر من النص أو اسم النطاق."""
    lowered = text.lower()
    for store in KNOWN_STORES:
        if store.lower() in lowered:
            return store

    domain = urlparse(link).netloc.lower().removeprefix("www.")
    if domain:
        return domain.split(".")[0].capitalize()
    return "متجر عالمي"


def extract_prices(text: str, default_currency: str) -> tuple[float, float, str, int]:
    """استخراج السعر بعد الخصم والسعر الأصلي ونسبة التوفير من نص العرض."""
    currency = default_currency if default_currency in VALID_CURRENCIES else "USD"
    if "€" in text or "eur" in text.lower():
        currency = "EUR"
    elif "sar" in text.lower() or "ر.س" in text:
        currency = "SAR"
    elif "$" in text or "usd" in text.lower():
        currency = "USD"

    price_matches = re.findall(r"(?:[$€]|USD|EUR|SAR)\s*(\d+(?:[.,]\d{1,2})?)", text, re.IGNORECASE)
    if not price_matches:
        price_matches = re.findall(r"(\d+(?:[.,]\d{1,2})?)\s*(?:USD|EUR|SAR|ر\.س)", text, re.IGNORECASE)

    numbers = []
    for match in price_matches:
        try:
            val = float(match.replace(",", ""))
            if val > 0:
                numbers.append(round(val, 2))
        except ValueError:
            continue

    pct_match = re.search(r"(\d{1,2})\s*%\s*off", text, re.IGNORECASE)
    explicit_pct = int(pct_match.group(1)) if pct_match else 0

    if len(numbers) >= 2:
        low, high = min(numbers[0], numbers[1]), max(numbers[0], numbers[1])
        if high > low:
            pct = round(((high - low) / high) * 100)
            return high, low, currency, max(1, min(pct, 95))

    if len(numbers) == 1:
        discounted = numbers[0]
        pct = explicit_pct if 5 <= explicit_pct <= 90 else 25
        original = round(discounted / (1 - pct / 100), 2)
        return original, discounted, currency, pct

    pct = explicit_pct if 5 <= explicit_pct <= 90 else 25
    return 100.0, float(100 -
