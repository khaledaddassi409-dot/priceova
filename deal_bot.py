"""
Priceova Automated Deals Bot
----------------------------
يسحب عروضاً جديدة من خلاصات RSS، يعالجها عبر Gemini API (عند توفر GEMINI_API_KEY)
أو عبر محلل محلي بديل (Fallback)، ثم يحدّث ملف deals.json في الجذر الرئيسي للمستودع بشكل آمن دون تكرار.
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

DEALS_JSON_PATH = Path("deals.json")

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
    target = path.resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".deals_", suffix=".tmp", dir=str(target.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(deals, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp_path, target)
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
    return 100.0, float(100 - pct), currency, pct


def extract_coupon(text: str) -> str | None:
    """البحث عن كود كوبون محتمل داخل نص العرض."""
    match = re.search(r"(?:code|coupon|promo)[:\s]+([A-Z0-9]{4,16})", text, re.IGNORECASE)
    return match.group(1).upper() if match else None


def build_fallback_deal(
    raw_title: str,
    raw_summary: str,
    link: str,
    feed_cfg: dict[str, str],
) -> dict[str, Any]:
    """صياغة بيانات العرض محلياً دون الحاجة إلى Gemini API."""
    combined = f"{raw_title} {raw_summary}"
    category = infer_category(combined)
    region = infer_region(combined, feed_cfg.get("default_region", "usa"))
    store = infer_store(combined, link)
    original_price, discounted_price, currency, discount_pct = extract_prices(
        combined, feed_cfg.get("default_currency", "USD")
    )
    coupon = extract_coupon(combined)

    clean_title = re.sub(r"\s*-\s*Slickdeals.*$", "", raw_title, flags=re.IGNORECASE).strip()
    arabic_title = f"عرض {store}: {clean_title}" if clean_title else f"صفقة مميزة من {store}"

    terms = [
        "عرض مضاف آلياً — يُرجى مراجعة السعر النهائي في صفحة المتجر",
        f"متاح عبر متجر {store} لفترة محدودة حتى نفاد الكمية",
    ]
    if coupon:
        terms.append(f"أدخل الكود {coupon} عند إتمام الدفع لتفعيل الخصم")

    return {
        "title": arabic_title,
        "store": store,
        "category": category,
        "region": region,
        "originalPrice": original_price,
        "discountedPrice": discounted_price,
        "currency": currency,
        "discountPercentage": discount_pct,
        "couponCode": coupon,
        "terms": terms,
    }


def enrich_with_gemini(
    raw_title: str,
    raw_summary: str,
    link: str,
    feed_cfg: dict[str, str],
) -> dict[str, Any] | None:
    """استخدام Gemini API لصياغة العرض بالعربية واستخراج الحقول المهيكلة."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    try:
        from google import genai
    except ImportError:
        print("ℹ️ حزمة google-genai غير مثبتة؛ سيتم استخدام المحلل المحلي البديل.")
        return None

    prompt = f"""
أنت محرر عروض محترف لمنصة التسوق العربية Priceova.
حلل العرض التالي المستخرج من RSS وأرجع كائن JSON صالحاً فقط (بدون Markdown أو نص إضافي) بالبنية التالية:
{{
  "title": "عنوان عربي جذاب وواضح للمنتج أو العرض",
  "store": "اسم المتجر بالإنجليزية أو العربية",
  "category": "واحدة فقط من: electronics, fashion, travel, software",
  "region": "واحدة فقط من: all, gulf, europe, usa",
  "originalPrice": 100,
  "discountedPrice": 75,
  "currency": "واحدة فقط من: USD, EUR, SAR",
  "discountPercentage": 25,
  "couponCode": "الكود إن وجد أو null",
  "terms": ["شرط مختصر بالعربية 1", "شرط مختصر بالعربية 2"]
}}

بيانات العرض:
- العنوان: {raw_title}
- الوصف: {raw_summary[:600]}
- الرابط: {link}
- المنطقة الافتراضية: {feed_cfg.get("default_region", "usa")}
- العملة الافتراضية: {feed_cfg.get("default_currency", "USD")}
""".strip()

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )
        text = (response.text or "").strip()
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE | re.DOTALL).strip()
        parsed = json.loads(text)
        if not isinstance(parsed, dict):
            return None

        category = parsed.get("category")
        region = parsed.get("region")
        currency = parsed.get("currency")
        orig = float(parsed.get("originalPrice", 0) or 0)
        disc = float(parsed.get("discountedPrice", 0) or 0)

        if orig <= 0 or disc <= 0 or disc > orig:
            orig, disc, currency_fb, pct_fb = extract_prices(
                f"{raw_title} {raw_summary}", feed_cfg.get("default_currency", "USD")
            )
            pct = pct_fb
            if currency not in VALID_CURRENCIES:
                currency = currency_fb
        else:
            pct = int(parsed.get("discountPercentage") or round(((orig - disc) / orig) * 100))

        terms = parsed.get("terms")
        if not isinstance(terms, list) or not terms:
            terms = ["يسري العرض لفترة محدودة حسب توفر المخزون"]

        raw_coupon = parsed.get("couponCode")
        coupon_str = str(raw_coupon).strip() if raw_coupon is not None else ""
        coupon_code = None if coupon_str.lower() in ("", "null", "none", "n/a") else coupon_str

        return {
            "title": str(parsed.get("title") or raw_title).strip(),
            "store": str(parsed.get("store") or infer_store(raw_title, link)).strip(),
            "category": category if category in VALID_CATEGORIES else infer_category(raw_title),
            "region": region if region in VALID_REGIONS else feed_cfg.get("default_region", "usa"),
            "originalPrice": round(orig, 2),
            "discountedPrice": round(disc, 2),
            "currency": currency if currency in VALID_CURRENCIES else "USD",
            "discountPercentage": max(1, min(int(pct), 95)),
            "couponCode": coupon_code,
            "terms": [str(t).strip() for t in terms[:3] if str(t).strip()],
        }
    except Exception as exc:
        print(f"⚠️ تعذر التحليل عبر Gemini API ({exc}) — التحويل إلى Fallback المحلي.")
        return None


def assemble_deal_record(
    deal_id: int,
    structured: dict[str, Any],
    link: str,
    image_url: str,
    source_title: str,
) -> dict[str, Any]:
    """بناء سجل العرض النهائي المتوافق مع بنية مشروع Priceova."""
    orig = float(structured["originalPrice"])
    disc = float(structured["discountedPrice"])
    competitor_price = round(orig if orig > disc else disc * 1.15, 2)

    return {
        "id": deal_id,
        "title": structured["title"],
        "store": structured["store"],
        "category": structured["category"],
        "region": structured["region"],
        "originalPrice": orig,
        "discountedPrice": disc,
        "currency": structured["currency"],
        "discountPercentage": structured["discountPercentage"],
        "couponCode": structured.get("couponCode"),
        "affiliateUrl": link,
        "competitorComparison": {
            "storeName": "السعر المعتاد بالسوق",
            "price": competitor_price,
        },
        "imageUrl": image_url,
        "isHotDeal": structured["discountPercentage"] >= 35,
        "verifiedAt": "تم التحقق اليوم",
        "expiresIn": "ينتهي خلال 48 ساعة",
        "terms": structured["terms"],
        "sourceTitle": source_title,
    }


def run_bot() -> int:
    """تشغيل دورة تحديث العروض وإرجاع عدد العروض الجديدة المضافة."""
    existing_deals = load_existing_deals(DEALS_JSON_PATH)
    seen_urls = {normalize_url(d.get("affiliateUrl", "")) for d in existing_deals if d.get("affiliateUrl")}
    seen_titles = {
        normalize_title(d.get("sourceTitle") or d.get("title", ""))
        for d in existing_deals
        if d.get("sourceTitle") or d.get("title")
    }

    next_id = max((int(d.get("id", 0)) for d in existing_deals), default=200) + 1
    new_deals: list[dict[str, Any]] = []
    use_gemini = bool(os.getenv("GEMINI_API_KEY", "").strip())
    print(f"🤖 بدء تشغيل بوت Priceova (وضع الذكاء الاصطناعي: {'Gemini API' if use_gemini else 'Fallback محلي'})")

    for feed_cfg in RSS_FEEDS:
        feed_name = feed_cfg["name"]
        feed_url = feed_cfg["url"]
        try:
            entries = fetch_feed_entries(feed_url)
        except Exception as exc:
            print(f"⚠️ تعذر جلب خلاصة {feed_name}: {exc}")
            continue

        print(f"📡 {feed_name}: تم جلب {len(entries)} عنصراً")
        for entry in entries:
            link = (entry.get("link") or "").strip()
            raw_title = strip_html(entry.get("title") or "")
            raw_summary = strip_html(entry.get("summary") or entry.get("description") or "")

            if not link or not raw_title:
                continue

            norm_link = normalize_url(link)
            norm_title = normalize_title(raw_title)
            if norm_link in seen_urls or norm_title in seen_titles:
                continue

            structured = None
            if use_gemini:
                structured = enrich_with_gemini(raw_title, raw_summary, link, feed_cfg)
            if structured is None:
                structured = build_fallback_deal(raw_title, raw_summary, link, feed_cfg)

            image_url = extract_image_from_entry(entry, structured["category"])
            record = assemble_deal_record(next_id, structured, link, image_url, raw_title)

            new_deals.append(record)
            seen_urls.add(norm_link)
            seen_titles.add(norm_title)
            next_id += 1

    if not new_deals:
        resolved_path = DEALS_JSON_PATH.resolve()
        file_size = resolved_path.stat().st_size if resolved_path.exists() else 0
        print("✅ لا توجد عروض جديدة لإضافتها حالياً.")
        print(f"📁 المسار الكامل: {resolved_path}")
        print(f"📦 عدد العروض المحفوظة: {len(existing_deals)} | 📏 حجم الملف: {file_size} بايت")
        return 0

    merged_deals = (new_deals + existing_deals)[:MAX_TOTAL_DEALS_IN_FILE]
    save_deals_atomically(DEALS_JSON_PATH, merged_deals)
    resolved_path = DEALS_JSON_PATH.resolve()
    file_size = resolved_path.stat().st_size
    print(f"🎉 تم إضافة {len(new_deals)} عرضاً جديداً إلى {DEALS_JSON_PATH.name}.")
    print(f"📁 المسار الكامل: {resolved_path}")
    print(f"📦 عدد العروض المحفوظة: {len(merged_deals)} | 📏 حجم الملف: {file_size} بايت")
    return len(new_deals)


if __name__ == "__main__":
    run_bot()
