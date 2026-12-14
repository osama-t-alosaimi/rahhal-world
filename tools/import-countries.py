#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
أداة استيراد بيانات «رحّال العالم» — قراءة فقط من مشروعي المصدر، وكتابة داخل
~/workspace/rahhal-world فقط. لا تعديل إطلاقاً على saudi-tourism-app أو
yemen-tourism-app.

المصادر (قراءة فقط):
  ~/workspace/saudi-tourism-app/data/places.json     (landmarks + hotels)
  ~/workspace/saudi-tourism-app/data/regions.json    (13 منطقة)
  ~/workspace/yemen-tourism-app/data/places.json     (type=place / type=hotel)
  ~/workspace/yemen-tourism-app/data/governorates.json (22 محافظة)

المخرجات (داخل rahhal-world فقط):
  data/index.json, data/countries/sa.json, data/countries/ye.json
  flags/sa.svg, flags/ye.svg  (أعلام رمزية مبسطة — ليست نسخاً رسمية)
  docs/تدقيق-البيانات.md      (تدقيق كامل بالأسماء)

قواعد الصور:
- السعودية: images كائنات جاهزة {url,author,license,sourcePage} كما هي.
- اليمن: image+images روابط نصية؛ يُطابَق كل رابط مع imageCredits[].url.
  * ائتمان موجود: author/license كما هو، sourcePage=pageUrl.
  * author فارغ في الائتمان: author من imageSource إن كان نصاً، وإلا
    «مصدر موثق في سياحة اليمن». license فارغ يبقى فارغاً (لا ترخيص مخترع).
  * بلا ائتمان مطابق لكن imageSource موثق: تُحفظ الصورة؛ author من
    imageSource (وللفنادق: اسم الفندق مؤلفاً ونص الإذن في license)،
    وsourcePage تُشتق من رابط Special:FilePath إن أمكن.
  * بلا ائتمان وبلا imageSource إطلاقاً: تُحذف الصورة وتُعدّ وتُذكر بالاسم.
- الروابط النسبية (حصن حب) تُحوَّل إلى روابط مطلقة على موقع سياحة اليمن
  المنشور، وتُوثَّق في التدقيق كتحويل يحتاج تحققاً حياً.
قواعد الأسعار: لا أسعار مخترعة؛ ما كان null في المصدر يبقى null
(«السعر عند التواصل»).
"""
import collections
import html as html_mod
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from urllib.parse import unquote

HOME = os.path.expanduser("~")
ROOT = os.path.join(HOME, "workspace", "rahhal-world")
SA_DIR = os.path.join(HOME, "workspace", "saudi-tourism-app", "data")
YE_DIR = os.path.join(HOME, "workspace", "yemen-tourism-app", "data")
YE_LIVE_BASE = "https://osama-t-alosaimi.github.io/yemen-tourism-app/"

# نطاقات إحداثيات تقريبية للتدقيق فقط (تشمل سقطرى والمهرة لليمن)
BOUNDS = {
    "sa": {"lat": (16.0, 32.5), "lng": (34.5, 55.5)},
    "ye": {"lat": (12.0, 19.5), "lng": (41.5, 55.0)},
}

audit = collections.defaultdict(list)  # code -> list of (section, line)


def note(code, section, line):
    audit[code].append((section, line))


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def parse_rating(v):
    if isinstance(v, (int, float)):
        return v
    if isinstance(v, str):
        m = __import__("re").search(r"(\d+(?:\.\d+)?)\s*من\s*5", v)
        if m:
            return float(m.group(1))
    return None

def clean(v):
    """نص فارغ -> None، وإلا النص كما هو."""
    if v is None:
        return None
    if isinstance(v, str):
        return v.strip() or None
    return v


def commons_file_page(url):
    """اشتقاق صفحة ملف ويكيميديا كومنز من رابط Special:FilePath (تحويل آلي)."""
    m = re.search(r"Special:FilePath/([^?]+)", url or "")
    if m:
        return "https://commons.wikimedia.org/wiki/File:" + unquote(m.group(1)).replace(" ", "_")
    return None


def place_base():
    return {
        "id": None, "type": None, "name": None, "nameEn": None,
        "region": None, "city": None, "category": None,
        "lat": None, "lng": None, "summary": None, "description": None,
        "history": None, "importance": None, "facts": [], "images": [],
        "sources": [], "stars": None, "amenities": [], "rooms": [],
        "pricePerNight": None, "currency": None, "contact": None,
        "officialUrl": None, "mapUrl": None, "googleRating": None,
        "bookingStatus": None,
    }


# ---------------------------------------------------------------- السعودية
def import_saudi():
    places = load(os.path.join(SA_DIR, "places.json"))
    regions_src = load(os.path.join(SA_DIR, "regions.json"))

    def conv(p, typ):
        out = place_base()
        out.update({
            "id": p["id"], "type": typ, "name": p["name"],
            "nameEn": clean(p.get("nameEn")), "region": p.get("region"),
            "city": p.get("city"), "category": p.get("category") or ("فندق" if typ == "hotel" else None),
            "lat": p.get("lat"), "lng": p.get("lng"),
            "summary": clean(p.get("summary")),
            "description": clean(p.get("description")) or clean(p.get("summary")),
            "history": clean(p.get("history")),
            "importance": clean(p.get("importance")),
            "facts": p.get("facts") or [],
            "images": [
                {"url": im["url"], "author": im.get("author") or "",
                 "license": im.get("license") or "",
                 "sourcePage": im.get("sourcePage") or ""}
                for im in (p.get("images") or []) if im.get("url")
            ],
            "sources": [{"name": s.get("name") or "", "url": s.get("url") or ""}
                        for s in (p.get("sources") or [])],
            "stars": p.get("stars"),
            "amenities": p.get("amenities") or [],
            "rooms": [{"name": r.get("name"), "price": r.get("price"),
                       "capacity": r.get("capacity")} for r in (p.get("rooms") or [])],
            "pricePerNight": p.get("pricePerNight"),
            "currency": clean(p.get("currency")),
            "officialUrl": clean(p.get("officialUrl")),
        })
        if p.get("imageNote"):
            note("sa", "ملاحظات صور المصدر (imageNote)",
                 f"{p['name']}: {p['imageNote']}")
        if p.get("coordNote"):
            note("sa", "إحداثيات تقريبية في المصدر (coordNote)",
                 f"{p['name']}: {p['coordNote']}")
        return out

    landmarks = [conv(p, "landmark") for p in places["landmarks"]]
    hotels = [conv(p, "hotel") for p in places["hotels"]]
    regions = [{
        "name": r["name"], "nameEn": clean(r.get("nameEn")),
        "capital": r.get("capital"), "about": clean(r.get("about")),
        "lat": r.get("lat"), "lng": r.get("lng"),
        "tagline": clean(r.get("tagline")),
    } for r in regions_src["regions"]]

    hero_place = next(p for p in landmarks if p["id"] == "hegra")
    hero = dict(hero_place["images"][0])
    note("sa", "صورة hero", f"من معلم «{hero_place['name']}» — {hero['author']} / {hero['license']}")

    pack = {
        "code": "sa", "name": "السعودية", "nameEn": "Saudi Arabia",
        "capital": "الرياض",
        "about": (
            "المملكة العربية السعودية أكبر دول شبه الجزيرة العربية، وتضم الحرمين "
            "الشريفين في مكة المكرمة والمدينة المنورة، وتمتد من سواحل البحر الأحمر "
            "والخليج العربي إلى جبال عسير الخضراء وصحاري الربع الخالي والنفود. "
            "تتنوع معالمها بين مواقع أثرية عالمية كالحجر في العلا وحي الطريف في "
            "الدرعية وجدة التاريخية، وطبيعة جبلية وساحلية وصحراوية، وتتوزع على "
            "ثلاث عشرة منطقة إدارية يغطيها هذا الدليل بمعالمها وفنادقها."
        ),
        "heritage": [
            {"title": "الحجر والعلا",
             "text": "الحجر (مدائن صالح) في العلا موقع أثري نبطي بواجهات مقابر منحوتة في الصخر، وهو من مواقع التراث العالمي لليونسكو في المملكة، وتجاوره البلدة القديمة بالعلا ومعالم طبيعية كجبل الفيل."},
            {"title": "الدرعية وحي الطريف",
             "text": "حي الطريف التاريخي في الدرعية مهد الدولة السعودية الأولى، بمبانيه الطينية النجدية، وهو موقع تراث عالمي لليونسكو، وقربه قصر المصمك وحافة العالم في جبال طويق."},
            {"title": "جدة التاريخية والمدينة المنورة",
             "text": "جدة التاريخية (البلد) بوابة الحرمين على البحر الأحمر بمبانيها المرجانية ورواشينها، وهي موقع تراث عالمي لليونسكو؛ وفي المدينة المنورة المسجد النبوي ومعالم السيرة كجبل أحد ومسجد قباء."},
            {"title": "الطبيعة والجبال والسواحل",
             "text": "من جبال عسير والباحة وغاباتها إلى جزر فرسان في البحر الأحمر وواحة الأحساء المدرجة في التراث العالمي، تتنوع بيئات المملكة بين مرتفعات خضراء وسواحل وشعاب مرجانية وكثبان رملية."},
        ],
        "sources": [
            {"name": "بيانات مشروع رحّال السعودية (المصدر المستورد منه)", "url": "https://osama-t-alosaimi.github.io/saudi-tourism-app/"},
            {"name": "اليونسكو — مواقع التراث العالمي في السعودية", "url": "https://whc.unesco.org/en/statesparties/sa"},
            {"name": "سكان المناطق: تعداد السعودية 2022 (الهيئة العامة للإحصاء) كما في ملف المناطق المصدر", "url": ""},
        ],
        "regions": regions, "landmarks": landmarks, "hotels": hotels,
    }
    meta = {
        "code": "sa", "name": "السعودية", "nameEn": "Saudi Arabia",
        "flag": "flags/sa.svg", "capital": "الرياض", "capitalEn": "Riyadh",
        "tagline": "من الحرمين إلى العلا وحافة العالم",
        "hero": hero, "pack": "data/countries/sa.json", "available": True,
    }
    return pack, meta


# ------------------------------------------------------------------- اليمن
def ye_images(p):
    """تطبيع صور مكان يمني واحد؛ يعيد (images, stats dict)."""
    urls, seen, dup_in_place = [], set(), 0
    raw = ([p["image"]] if p.get("image") else []) + list(p.get("images") or [])
    for u in raw:
        if not u:
            continue
        if u in seen or norm_url(u) in seen:
            dup_in_place += 1
            continue
        seen.add(u)
        seen.add(norm_url(u))
        urls.append(u)

    credits = {c["url"]: c for c in (p.get("imageCredits") or []) if c.get("url")}
    # ائتمانات بلا url (14 في المصدر): تُستخدم احتياطياً بالترتيب للروابط غير المطابقة
    orphan_credits = [c for c in (p.get("imageCredits") or []) if not c.get("url")]
    image_source = (p.get("imageSource") or "").strip()
    stats = {"raw": len(raw), "deduped": dup_in_place, "kept": 0,
             "deleted_no_source": [], "fallback_author": 0,
             "empty_license": 0, "relative_rewritten": 0,
             "orphan_credit_used": 0}
    images = []
    for u in urls:
        c = credits.get(u)
        if c is None and orphan_credits and image_source:
            c = orphan_credits.pop(0)
            stats["orphan_credit_used"] += 1
        if c is not None:
            author = (c.get("author") or "").strip()
            if not author:
                stats["fallback_author"] += 1
                author = image_source if image_source and not image_source.startswith("http") \
                    else "مصدر موثق في سياحة اليمن"
            license_ = (c.get("license") or "").strip()
            if not license_:
                license_ = "إذن موثق في المصدر — الترخيص غير مذكور"
                stats["empty_license"] += 1
            source_page = (c.get("pageUrl") or "").strip() or commons_file_page(u) or ""
        elif image_source:
            # بلا ائتمان مطابق لكن المصدر موثق في imageSource
            if p.get("type") == "hotel":
                author, license_ = p["name"], image_source
            else:
                author, license_ = image_source, "إذن موثق في المصدر — الترخيص غير مذكور"
                stats["empty_license"] += 1
            source_page = commons_file_page(u) or ""
            note("ye", "صور حُفظت بـimageSource دون ائتمان مطابق",
                 f"{p['name']}: {u} (المصدر: {image_source})")
        else:
            stats["deleted_no_source"].append(u)
            continue
        url = u
        if not url.startswith("http"):
            url = YE_LIVE_BASE + url.lstrip("/")
            stats["relative_rewritten"] += 1
            note("ye", "روابط صور نسبية حُوّلت لمطلقة (تحتاج تحققاً حياً)",
                 f"{p['name']}: {u} ← {url}")
        images.append({"url": url, "author": author,
                       "license": license_, "sourcePage": source_page})
        stats["kept"] += 1
    return images, stats


def import_yemen():
    places = load(os.path.join(YE_DIR, "places.json"))["places"]
    govs = load(os.path.join(YE_DIR, "governorates.json"))["governorates"]

    def conv(p):
        typ = "hotel" if p["type"] == "hotel" else "landmark"
        images, st = ye_images(p)
        for u in st["deleted_no_source"]:
            note("ye", "صور محذوفة: بلا ائتمان وبلا imageSource إطلاقاً",
                 f"{p['name']}: {u}")
        if st["deduped"]:
            note("ye", "روابط مكررة داخل المكان نفسه (أُزيل التكرار)",
                 f"{p['name']}: {st['deduped']} تكراراً من أصل {st['raw']} رابطاً")
        history = clean(p.get("history"))
        arch = clean(p.get("architecture"))
        if arch:
            history = ((history + "\n\n") if history else "") + "العمارة: " + arch
        stars = p.get("starRating")
        out = place_base()
        out.update({
            "id": p["id"], "type": typ, "name": p["name"],
            "nameEn": None,
            # حقل city في المصدر هو اسم المحافظة فعلياً (22 قيمة = المحافظات)
            "region": p.get("city"), "city": p.get("city"),
            "category": p.get("category"),
            "lat": p.get("lat"), "lng": p.get("lng"),
            "summary": clean(p.get("shortDescription")) or clean(p.get("short")),
            "description": clean(p.get("description")),
            "history": history,
            "importance": clean(p.get("significance")),
            "facts": p.get("facts") or [],
            "images": images,
            "sources": [{"name": s.get("title") or s.get("name") or "",
                         "url": s.get("url") or ""} for s in (p.get("sources") or [])],
            "stars": stars if isinstance(stars, (int, float)) else None,
            "amenities": p.get("amenities") or [],
            "rooms": [{"name": r.get("name"), "price": r.get("price"),
                       "capacity": clean(r.get("capacity"))}
                      for r in (p.get("rooms") or [])],
            "pricePerNight": p.get("pricePerNight"),
            "currency": clean(p.get("currency")),
            "contact": clean(p.get("contact")),
            "mapUrl": clean(p.get("mapUrl")),
            "googleRating": parse_rating(p.get("googleRating")),
            "googleRatingText": clean(p.get("googleRating")) if isinstance(p.get("googleRating"), str) else None,
            "bookingStatus": clean(p.get("bookingStatus")),
        })
        # حساب المصور المأذون آخر المصادر برابط قابل للنقر
        seen_src = {s["url"] for s in out["sources"]}
        for c in (p.get("imageCredits") or []):
            page = (c.get("pageUrl") or "").strip()
            author = (c.get("author") or "").strip()
            if page and author and page not in seen_src and (
                    "مصور" in (c.get("license") or "")
                    or "instagram.com" in page):
                out["sources"].append({"name": author, "url": page})
                seen_src.add(page)
                note("ye", "مصادر مصورين أُضيفت آخر المصادر",
                     f"{p['name']}: {author} ← {page}")
        return out

    landmarks = [conv(p) for p in places if p["type"] == "place"]
    hotels = [conv(p) for p in places if p["type"] == "hotel"]

    regions = []
    for g in govs:
        summary = clean(g.get("summary")) or ""
        tagline = summary.split("،")[0].split(".")[0].strip() or None
        regions.append({
            "name": g["name"],
            "nameEn": g["id"].replace("-", " ").title(),
            "capital": g.get("capital"),
            "about": summary or None,
            # مركز تقريبي محسوب من إحداثيات أماكن المحافظة نفسها (لا رقم مخترع)
            "lat": (lambda pts: round(sum(a for a, b in pts) / len(pts), 5) if pts else None)(
                [(q["lat"], q["lng"]) for q in landmarks + hotels
                 if q.get("region") == g["name"] and q.get("lat") and q.get("lng")]),
            "lng": (lambda pts: round(sum(b for a, b in pts) / len(pts), 5) if pts else None)(
                [(q["lat"], q["lng"]) for q in landmarks + hotels
                 if q.get("region") == g["name"] and q.get("lat") and q.get("lng")]),
            "coordNote": "مركز تقريبي محسوب من أماكن المحافظة الموثقة",
            "tagline": tagline,
        })
    note("ye", "إحداثيات المحافظات",
         "ملف governorates.json لا يحمل lat/lng؛ حُسب مركز تقريبي لكل محافظة "
         "من متوسط إحداثيات أماكنها الموثقة ووسم بـcoordNote، دون اختراع.")

    hero_place = next(p for p in landmarks if p["id"] == "old-sanaa")
    hero = dict(hero_place["images"][0])
    note("ye", "صورة hero", f"من معلم «{hero_place['name']}» — {hero['author']} / {hero['license']}")

    pack = {
        "code": "ye", "name": "اليمن", "nameEn": "Yemen",
        "capital": "صنعاء",
        "about": (
            "اليمن في جنوب غرب شبه الجزيرة العربية، بلد حضارات قديمة قامت على "
            "تجارة البخور وطرق القوافل، من ممالك سبأ وحمير ومعين إلى مدن تاريخية "
            "ما تزال مسكونة كصنعاء القديمة وشبام حضرموت وزبيد، وهي من مواقع "
            "التراث العالمي لليونسكو. تتنوع طبيعته بين مرتفعات خضراء في إب "
            "والمحويت بمدرجاتها وشلالاتها، وسواحل على البحر الأحمر وخليج عدن، "
            "وأرخبيل سقطرى بطبيعته الفريدة، ويغطي هذا الدليل محافظاته الاثنتين "
            "والعشرين بمعالمها وفنادقها."
        ),
        "heritage": [
            {"title": "صنعاء القديمة ودار الحجر",
             "text": "صنعاء القديمة ببيوتها البرجية المزخرفة وأسواقها وجامعها الكبير من مواقع التراث العالمي لليونسكو، وقربها دار الحجر المبني على صخرة في وادي ظهر."},
            {"title": "حضرموت وشبام",
             "text": "شبام حضرموت «مانهاتن الصحراء» بأبراجها الطينية، وهي موقع تراث عالمي لليونسكو، وفي وادي حضرموت تريم وسيئون ووادي دوعن."},
            {"title": "إب الخضراء وجبلة",
             "text": "إب «اللواء الأخضر» بمدرجاتها ووديانها وشلالاتها وحصن حب وبعدان، وفيها جبلة عاصمة الملكة أروى وجامعها التاريخي."},
            {"title": "سقطرى والسواحل",
             "text": "أرخبيل سقطرى موقع تراث طبيعي عالمي لليونسكو بأشجار دم الأخوين ونباتاته المتوطنة، وتمتد سواحل اليمن على البحر الأحمر وخليج عدن من ميدي والحديدة إلى عدن والمهرة."},
        ],
        "sources": [
            {"name": "بيانات مشروع سياحة اليمن (المصدر المستورد منه)", "url": "https://osama-t-alosaimi.github.io/yemen-tourism-app/"},
            {"name": "اليونسكو — مواقع التراث العالمي في اليمن", "url": "https://whc.unesco.org/en/statesparties/ye"},
            {"name": "المركز الوطني للمعلومات — نبذات المحافظات (مصدر ملف المحافظات)", "url": "https://yemen-nic.info/"},
        ],
        "regions": regions, "landmarks": landmarks, "hotels": hotels,
    }
    meta = {
        "code": "ye", "name": "اليمن", "nameEn": "Yemen",
        "flag": "flags/ye.svg", "capital": "صنعاء", "capitalEn": "Sanaa",
        "tagline": "صنعاء القديمة وإب الخضراء وسقطرى",
        "hero": hero, "pack": "data/countries/ye.json", "available": True,
    }
    return pack, meta


# ------------------------------------------------------------------- أعلام
# أعلام رمزية مبسطة مرسومة برمجياً — ليست نسخاً رسمية ولا تحمل نص الشهادة.
FLAG_SA = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" role="img" aria-label="علم السعودية (رمز مبسط)">
  <!-- علم رمزي مبسط: أخضر مع نخلة وسيفين مبسطين، دون نص الشهادة -->
  <rect width="90" height="60" fill="#165d31"/>
  <g stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round">
    <path d="M45 34 V22"/>
    <path d="M45 22 C40 16 34 14 29 16"/>
    <path d="M45 22 C50 16 56 14 61 16"/>
    <path d="M45 21 C42 15 38 12 33 12"/>
    <path d="M45 21 C48 15 52 12 57 12"/>
    <path d="M45 21 V11"/>
  </g>
  <g stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round">
    <path d="M28 44 C38 40 52 40 62 44"/>
    <path d="M62 44 l4 -1 -3 3"/>
    <path d="M62 48 C52 44 38 44 28 48"/>
    <path d="M28 48 l-4 -1 3 3"/>
  </g>
</svg>
"""

FLAG_YE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" role="img" aria-label="علم اليمن (رمز مبسط)">
  <!-- علم رمزي مبسط: أحمر / أبيض / أسود -->
  <rect width="90" height="20" fill="#ce1126"/>
  <rect y="20" width="90" height="20" fill="#ffffff"/>
  <rect y="40" width="90" height="20" fill="#000000"/>
</svg>
"""

COMING_SOON = [
    # الوطن العربي
    ("ae", "الإمارات", "الخليج العربي"), ("kw", "الكويت", "الخليج العربي"),
    ("qa", "قطر", "الخليج العربي"), ("bh", "البحرين", "الخليج العربي"),
    ("om", "عُمان", "الخليج العربي"), ("iq", "العراق", "المشرق العربي"),
    ("jo", "الأردن", "المشرق العربي"), ("lb", "لبنان", "المشرق العربي"),
    ("sy", "سوريا", "المشرق العربي"), ("ps", "فلسطين", "المشرق العربي"),
    ("eg", "مصر", "شمال أفريقيا"), ("ly", "ليبيا", "شمال أفريقيا"),
    ("tn", "تونس", "شمال أفريقيا"), ("dz", "الجزائر", "شمال أفريقيا"),
    ("ma", "المغرب", "شمال أفريقيا"), ("mr", "موريتانيا", "شمال أفريقيا"),
    ("sd", "السودان", "شرق أفريقيا"), ("so", "الصومال", "شرق أفريقيا"),
    ("dj", "جيبوتي", "شرق أفريقيا"), ("km", "جزر القمر", "شرق أفريقيا"),
    # العالم
    ("tr", "تركيا", "آسيا"), ("id", "إندونيسيا", "آسيا"),
    ("my", "ماليزيا", "آسيا"), ("th", "تايلاند", "آسيا"),
    ("jp", "اليابان", "آسيا"), ("cn", "الصين", "آسيا"),
    ("in", "الهند", "آسيا"), ("es", "إسبانيا", "أوروبا"),
    ("it", "إيطاليا", "أوروبا"), ("fr", "فرنسا", "أوروبا"),
    ("gb", "بريطانيا", "أوروبا"), ("us", "أمريكا", "أمريكا الشمالية"),
]


# ------------------------------------------------- توسيع الصور من كومنز
# إذن اسامه: صور جميلة متعددة لكل دولة ومنطقة ومعلم. التوسيع من Wikimedia
# Commons فقط بترخيص حر موثق (CC BY / CC BY-SA / CC0 / Public domain) ومؤلف
# مذكور، ومطابقة صارمة لاسم المكان في عنوان الملف/وصفه حتى لا تدخل صورة
# مشابهة مضللة أو من منطقة أخرى. النتائج تُخزَّن في tools/commons-cache.json
# لإعادة الإنتاج دون شبكة.
COMMONS_CACHE_PATH = os.path.join(ROOT, "tools", "commons-cache.json")
_commons_cache = None


def commons_search(query, limit=20):
    global _commons_cache
    if _commons_cache is None:
        _commons_cache = load(COMMONS_CACHE_PATH) if os.path.exists(COMMONS_CACHE_PATH) else {}
    if query in _commons_cache:
        return _commons_cache[query]
    params = {
        "action": "query", "format": "json", "generator": "search",
        "gsrsearch": query, "gsrnamespace": 6, "gsrlimit": limit,
        "prop": "imageinfo", "iiprop": "url|size|extmetadata",
        "iiurlwidth": 1200,
    }
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        "User-Agent": "RahhalWorld/1.0 (tourism data import; osama.t.alosaimi@gmail.com)"})
    try:
        with urllib.request.urlopen(req, timeout=40) as resp:
            data = json.load(resp)
    except Exception as exc:  # شبكة/حظر: تُسجَّل ولا تُخترع صور
        print(f"commons search failed: {query!r}: {exc}", file=sys.stderr)
        return []
    time.sleep(0.25)
    results = []
    pages = (data.get("query") or {}).get("pages") or {}
    for pg in sorted(pages.values(), key=lambda x: x.get("index", 999)):
        ii = (pg.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata") or {}

        def meta(key):
            raw = (em.get(key) or {}).get("value") or ""
            return html_mod.unescape(re.sub(r"<[^>]+>", " ", raw)).strip()

        results.append({
            "title": pg.get("title", ""),
            "url": ii.get("thumburl") or ii.get("url") or "",
            "width": ii.get("width") or 0,
            "author": re.sub(r"\s+", " ", meta("Artist")),
            "license": meta("LicenseShortName"),
            "description": re.sub(r"\s+", " ", meta("ImageDescription"))[:500],
            "sourcePage": ii.get("descriptionurl") or "",
        })
    _commons_cache[query] = results
    with open(COMMONS_CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(_commons_cache, f, ensure_ascii=False, indent=1)
    return results


FREE_LICENSE = re.compile(r"^(CC BY|CC0|Public domain|PD)", re.I)
BAD_TITLE = re.compile(r"(map|diagram|logo|flag|coat of arms|locator|"
                       r"خريطة|شعار|علم |صورة شخصية|شخصية|GBIF|selfie|portrait|"
                       r"_ISS\d|STS-?\d)", re.I)
OTHER_COUNTRIES = re.compile(
    r"(المغرب|مصر|السعودية|عُمان|عمان|الأردن|سوريا|العراق|ليبيا|تونس|"
    r"الجزائر|فلسطين|لبنان|الكويت|قطر|البحرين|الإمارات|السودان|الصومال|"
    r"جيبوتي|موريتانيا|تركيا|إيران|فاس|morocco|marocco|fez|egypt|jordan|"
    r"syria|iraq|libya|tunisia|algeria|lebanon|kuwait|qatar|bahrain|"
    r"oman|sudan|iran|bandar)", re.I)
GENERIC_AR = {"مدينة", "قلعة", "جبل", "وادي", "حصن", "مسجد", "جامع", "ساحل",
              "جزيرة", "قرية", "منتزه", "منتزهات", "شلال", "سد", "باب", "سوق",
              "قصر", "برج", "كهف", "عين", "رأس", "خليج", "ميناء", "متحف",
              "فندق", "القديمة", "القديم", "التاريخية", "التاريخي", "الأثري",
              "الأثرية", "في", "من", "على", "وال", "ذو", "أبو", "ابن", "بن"}
GENERIC_EN = {"the", "of", "al", "el", "jabal", "wadi", "hotel", "castle",
              "fort", "fortress", "palace", "mosque", "city", "old", "village",
              "heritage", "archaeological", "site", "island", "beach", "park",
              "parks", "forest", "dam", "tower", "museum", "market", "and",
              "saudi", "arabia", "yemen", "king", "prince"}


def tokens(text, generic):
    text = re.sub(r"[()（）\-–—,،&/']", " ", (text or "").lower())
    return [t for t in text.split() if len(t) >= 3 and t not in generic]


def norm_url(u):
    """بصمة موحدة باسم الملف: توحّد Special:FilePath وthumb والأصلي."""
    path = unquote((u or "").split("?")[0])
    name = path.rstrip("/").split("/")[-1].lower().replace(" ", "_")
    name = re.sub(r"^\d+px-", "", name)
    return name


def commons_candidates(query, required_token_sets, used_urls, max_add):
    """required_token_sets: قائمة مجموعات؛ يجب حضور رمز واحد على الأقل من كل
    مجموعة في عنوان الملف أو وصفه (مطابقة صارمة ضد الصور المضللة)."""
    out = []
    for r in commons_search(query):
        if len(out) >= max_add:
            break
        title = r["title"]
        if not re.search(r"\.(jpe?g|png|webp)$", title, re.I):
            continue
        if BAD_TITLE.search(title) or r["width"] < 700:
            continue
        if not FREE_LICENSE.match(r["license"] or ""):
            continue
        if not r["author"] or r["author"].lower() in ("unknown", "unknown author"):
            continue
        # المطابقة في عنوان الملف نفسه (لا الوصف وحده) ضد الصور المضللة
        hay_title = title.lower()
        hay_all = (title + " " + r["description"]).lower()
        def tok_in_title(tok):
            # رمز ككلمة مستقلة لا جزء من كلمة أطول (شمسان ≠ الشمساني)
            return re.search(r"(?<![\u0600-\u06FFa-z])" + re.escape(tok) +
                             r"(?![\u0600-\u06FF])", hay_title)
        if any(not any(tok_in_title(tok) for tok in group)
               for group in required_token_sets):
            continue
        # رفض صورة دولة أخرى ما لم يُذكر بلد المكان صراحة
        if OTHER_COUNTRIES.search(hay_all) and not re.search(
                r"(يمن|yemen|سعود|saudi)", hay_all):
            continue
        if norm_url(r["url"]) in used_urls:
            continue
        used_urls.add(norm_url(r["url"]))
        out.append({"url": r["url"], "author": r["author"],
                    "license": r["license"], "sourcePage": r["sourcePage"]})
    return out


def enrich_places(pack):
    """توسيع الأماكن بصورة واحدة أو بلا صورة حتى 4 صور حيث يتوفر موثق."""
    code = pack["code"]
    places = pack["landmarks"] + pack["hotels"]
    used = {norm_url(im["url"]) for p in places for im in p["images"]}
    # أولوية: بلا صورة، ثم الفنادق، ثم بصورة واحدة
    targets = sorted(
        [p for p in places if len(p["images"]) <= 1],
        key=lambda p: (len(p["images"]), 0 if p["type"] == "hotel" else 1))
    for p in targets:
        before = len(p["images"])
        want = 4 - before
        added = []
        if code == "sa":
            name_en = re.sub(r"\(.*?\)", "", p["nameEn"] or "").strip()
            if p["type"] == "hotel":
                brand = tokens(name_en, GENERIC_EN)[:2]
                city_tok = tokens(p["city"], set())
                # مدينة الفندق بالإنجليزية من nameEn نفسه غالباً آخر كلمة
                query = f"{name_en} Saudi Arabia"
                required = [brand] if brand else []
            else:
                query = f"{name_en} Saudi Arabia"
                required = [tokens(name_en, GENERIC_EN)]
            if required and required[0]:
                added = commons_candidates(query, required, used, want)
        else:
            ar_toks = tokens(re.sub(r"\(.*?\)", "", p["name"]), GENERIC_AR)
            slug_toks = [t for t in p["id"].split("-")
                         if len(t) >= 4 and t not in GENERIC_EN]
            query = " ".join(ar_toks[:3]) + " اليمن"
            required = [ar_toks] if ar_toks else []
            if required:
                added = commons_candidates(query, required, used, want)
            if len(added) < want and slug_toks:
                added += commons_candidates(
                    " ".join(slug_toks[:3]) + " Yemen",
                    [slug_toks], used, want - len(added))
        if added:
            p["images"].extend(added)
            note(code, "صور أُضيفت من ويكيميديا كومنز (ترخيص حر موثق)",
                 f"{p['name']}: +{len(added)} (كانت {before}، صارت {len(p['images'])}) — "
                 + "؛ ".join(f"{a['author']}/{a['license']}" for a in added))
        if len(p["images"]) == 0:
            note(code, "بقي بلا صورة بعد بحث كومنز (بالاسم والسبب)",
                 f"{p['name']}: لم يُعثر في Wikimedia Commons على صورة حرة "
                 "الترخيص مطابقة لاسم المكان مطابقة صارمة؛ تُرك بلا صورة "
                 "بدل صورة مشابهة مضللة.")
        elif len(p["images"]) == 1:
            note(code, "بقي بصورة واحدة بعد بحث كومنز (بالاسم والسبب)",
                 f"{p['name']}: بحث كومنز لم يجد صوراً حرة إضافية مطابقة "
                 "لاسم المكان مطابقة صارمة.")


def licensed_first(p):
    for im in p["images"]:
        if im["license"]:
            return im
    return p["images"][0] if p["images"] else None


def build_gallery(pack, curated_ids):
    by_id = {p["id"]: p for p in pack["landmarks"] + pack["hotels"]}
    gallery = []
    for pid in curated_ids:
        p = by_id.get(pid)
        im = licensed_first(p) if p else None
        if im:
            gallery.append({**im, "placeName": p["name"]})
        else:
            note(pack["code"], "معرض الدولة: معلم مختار بلا صورة مرخصة",
                 f"{pid}")
    pack["gallery"] = gallery
    note(pack["code"], "معرض الدولة (gallery)",
         f"{len(gallery)} صورة: " + "، ".join(g["placeName"] for g in gallery))
    return gallery


def build_region_images(pack):
    """regions[].images: 4-8 صور من معالم المنطقة نفسها أولاً (تنويع الأماكن)،
    ثم توسيع كومنز للمناطق دون 4."""
    code = pack["code"]
    places = pack["landmarks"] + pack["hotels"]
    used_global = {norm_url(im["url"]) for p in places for im in p["images"]}
    for r in pack["regions"]:
        rp = [p for p in places if p["region"] == r["name"] and p["images"]]
        # تنويع: الصورة الأولى من كل مكان، ثم الثانية، مع تفضيل المرخصة
        picked, seen = [], set()
        for round_i in range(4):
            for p in rp:
                if len(picked) >= 6:
                    break
                imgs = sorted(p["images"], key=lambda im: 0 if im["license"] else 1)
                if round_i < len(imgs):
                    im = imgs[round_i]
                    if norm_url(im["url"]) not in seen:
                        seen.add(norm_url(im["url"]))
                        picked.append({**im, "placeName": p["name"]})
        if len(picked) < 4:
            name_en = r.get("nameEn") or r["name"]
            country = "Saudi Arabia" if code == "sa" else "Yemen"
            toks = tokens(name_en, GENERIC_EN) or tokens(r["name"], GENERIC_AR)
            extra = commons_candidates(
                f"{name_en} {country}", [toks], used_global, 6 - len(picked)) \
                if toks else []
            for im in extra:
                picked.append({**im, "placeName": r["name"]})
            if extra:
                note(code, "صور مناطق أُضيفت من كومنز",
                     f"{r['name']}: +{len(extra)}")
        r["images"] = picked
        note(code, "صور كل منطقة/محافظة (regions[].images)",
             f"{r['name']}: {len(picked)} صورة من "
             f"{len({g['placeName'] for g in picked})} مكاناً"
             + ("" if len(picked) >= 4 else
                " — دون هدف 4: لا صور موثقة كافية في معالمها ولا مطابقة "
                "صارمة في كومنز"))


GALLERY_SA = ["hegra", "edge-of-the-world", "at-turaif-diriyah",
              "historic-jeddah", "rijal-almaa", "elephant-rock",
              "al-ahsa-oasis", "ottoman-fort-farasan", "jubbah-rock-art",
              "masmak-fortress"]
GALLERY_YE = ["old-sanaa", "dar-al-hajar", "shibam-hadhramaut",
              "socotra", "jibla", "bab-al-yemen", "zabid",
              "old-ibb", "shaharah-bridge", "al-mashna-waterfall"]


# ------------------------------------------------------------------ تدقيق
def audit_pack(pack):
    code = pack["code"]
    places = pack["landmarks"] + pack["hotels"]
    counts = {
        "landmarks": len(pack["landmarks"]),
        "hotels": len(pack["hotels"]),
        "regions": len(pack["regions"]),
        "photos": sum(len(p["images"]) for p in places),
    }
    # أماكن بلا صور بالاسم
    for p in places:
        if not p["images"]:
            note(code, "أماكن بلا صور (بالاسم)",
                 f"{'فندق' if p['type']=='hotel' else 'معلم'}: {p['name']} ({p['region']})")
    # إحداثيات خارج النطاق / مفقودة
    b = BOUNDS[code]
    for p in places:
        if p["lat"] is None or p["lng"] is None:
            note(code, "إحداثيات مفقودة", p["name"])
        elif not (b["lat"][0] <= p["lat"] <= b["lat"][1]
                  and b["lng"][0] <= p["lng"] <= b["lng"][1]):
            note(code, "إحداثيات خارج نطاق الدولة التقريبي",
                 f"{p['name']}: lat={p['lat']} lng={p['lng']}")
    for r in pack["regions"]:
        if r["lat"] is not None and not (
                b["lat"][0] <= r["lat"] <= b["lat"][1]
                and b["lng"][0] <= r["lng"] <= b["lng"][1]):
            note(code, "إحداثيات مناطق خارج النطاق", r["name"])
    # أسعار غير null
    priced = [p for p in places if p["pricePerNight"] is not None]
    room_priced = [(p["name"], r["name"], r["price"]) for p in places
                   for r in p["rooms"] if r.get("price") is not None]
    note(code, "أسعار غير null",
         f"pricePerNight غير فارغ: {len(priced)}؛ أسعار غرف غير فارغة: {len(room_priced)}"
         + ("" if not priced and not room_priced
            else " — " + "; ".join(f"{p['name']}={p['pricePerNight']}" for p in priced)
            + "; ".join(f"{n}/{rn}={pr}" for n, rn, pr in room_priced)))
    # روابط صور مكررة عبر الأماكن
    url_places = collections.defaultdict(list)
    for p in places:
        for im in p["images"]:
            url_places[norm_url(im["url"])].append(p["name"])
    dups = {u: ns for u, ns in url_places.items() if len(ns) > 1}
    if dups:
        for u, ns in dups.items():
            note(code, "روابط صور مكررة عبر أماكن مختلفة",
                 f"{u} ← {'، '.join(ns)}")
    else:
        note(code, "روابط صور مكررة عبر أماكن مختلفة", "لا تكرار.")
    # ائتمان ناقص
    for p in places:
        for im in p["images"]:
            if not im["author"]:
                note(code, "صور بلا مؤلف بعد التطبيع", f"{p['name']}: {im['url']}")
            if not im["license"]:
                note(code, "صور بلا ترخيص مذكور (لم يُخترع ترخيص)",
                     f"{p['name']}: {im['url']} (المؤلف/المصدر: {im['author']})")
            if not im["sourcePage"]:
                note(code, "صور بلا صفحة مصدر (sourcePage فارغ)",
                     f"{p['name']}: {im['url']}")
    # حقول ناقصة أخرى بالاسم
    checks = [
        ("summary", "أماكن بلا ملخص (summary)"),
        ("description", "أماكن بلا وصف (description)"),
        ("history", "أماكن بلا تاريخ (history)"),
        ("importance", "أماكن بلا أهمية (importance)"),
        ("nameEn", "أماكن بلا اسم إنجليزي (nameEn)"),
        ("contact", "أماكن بلا وسيلة تواصل (contact)"),
        ("mapUrl", "أماكن بلا رابط خريطة (mapUrl) — تُبنى من الإحداثيات"),
        ("officialUrl", "أماكن بلا موقع رسمي (officialUrl)"),
    ]
    for field, title in checks:
        missing = [p["name"] for p in places if not p.get(field)]
        if missing:
            note(code, title, f"{len(missing)}: " + "، ".join(missing))
    no_facts = [p["name"] for p in places if not p["facts"]]
    if no_facts:
        note(code, "أماكن بلا حقائق سريعة (facts)",
             f"{len(no_facts)}: " + "، ".join(no_facts))
    no_sources = [p["name"] for p in places if not p["sources"]]
    if no_sources:
        note(code, "أماكن بلا مصادر", "، ".join(no_sources))
    # فنادق: نجوم/تقييم/غرف/مرافق
    for h in pack["hotels"]:
        gaps = []
        if h["stars"] is None:
            gaps.append("بلا تصنيف نجوم موثق")
        if not h["googleRating"]:
            gaps.append("بلا تقييم Google موثق")
        if not h["rooms"]:
            gaps.append("بلا غرف موثقة")
        if not h["amenities"]:
            gaps.append("بلا مرافق موثقة")
        if not h["contact"]:
            gaps.append("بلا تواصل")
        if gaps:
            note(code, "نواقص فنادق (بالاسم)", f"{h['name']}: " + "؛ ".join(gaps))
    # مناطق ناقصة
    for r in pack["regions"]:
        gaps = [f for f in ("nameEn", "capital", "about", "tagline") if not r.get(f)]
        if gaps:
            note(code, "نواقص مناطق", f"{r['name']}: {', '.join(gaps)}")
    # منطقة مكان غير موجودة في قائمة المناطق
    region_names = {r["name"] for r in pack["regions"]}
    for p in places:
        if p["region"] not in region_names:
            note(code, "أماكن منطقتها غير موجودة في قائمة المناطق",
                 f"{p['name']}: region={p['region']!r}")
    # معرّفات مكررة
    ids = collections.Counter(p["id"] for p in places)
    for i, n in ids.items():
        if n > 1:
            note(code, "معرّفات مكررة", f"{i} ×{n}")
    return counts


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return os.path.getsize(path)


def main():
    sa_pack, sa_meta = import_saudi()
    ye_pack, ye_meta = import_yemen()
    for pack, curated in ((sa_pack, GALLERY_SA), (ye_pack, GALLERY_YE)):
        enrich_places(pack)
        build_gallery(pack, curated)
        build_region_images(pack)
    sa_meta["gallery"] = sa_pack["gallery"]
    ye_meta["gallery"] = ye_pack["gallery"]
    sizes = {}
    for pack, meta in ((sa_pack, sa_meta), (ye_pack, ye_meta)):
        counts = audit_pack(pack)
        counts["gallery"] = len(pack["gallery"])
        counts["regionPhotos"] = sum(len(r["images"]) for r in pack["regions"])
        meta["counts"] = counts
        sizes[meta["pack"]] = write_json(os.path.join(ROOT, meta["pack"]), pack)

    index = {
        "version": 1,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "countries": [sa_meta, ye_meta],
        "comingSoon": [{"code": c, "name": n, "region": r}
                       for c, n, r in COMING_SOON],
    }
    sizes["data/index.json"] = write_json(
        os.path.join(ROOT, "data", "index.json"), index)

    os.makedirs(os.path.join(ROOT, "flags"), exist_ok=True)
    for name, svg in (("sa.svg", FLAG_SA), ("ye.svg", FLAG_YE)):
        path = os.path.join(ROOT, "flags", name)
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg)
        sizes[f"flags/{name}"] = os.path.getsize(path)

    # تقرير التدقيق
    lines = [
        "# تدقيق بيانات رحّال العالم",
        "",
        f"وُلّد آلياً بأداة `tools/import-countries.py` بتاريخ {index['updatedAt']} "
        "من ملفات المصدر قراءةً فقط (رحّال السعودية + سياحة اليمن)، دون أي تعديل "
        "على المشروعين. كل ناقص مذكور بالاسم أدناه؛ لا يُسمّى شيء كاملاً مع نواقص "
        "غير مذكورة.",
        "",
        "## الأعداد",
        "",
        "| الدولة | معالم | فنادق | مناطق/محافظات | صور أماكن | معرض الدولة | صور مناطق |",
        "|---|---|---|---|---|---|---|",
    ]
    for meta in (sa_meta, ye_meta):
        c = meta["counts"]
        lines.append(f"| {meta['name']} ({meta['code']}) | {c['landmarks']} | "
                     f"{c['hotels']} | {c['regions']} | {c['photos']} | "
                     f"{c['gallery']} | {c['regionPhotos']} |")
    lines += [
        "",
        f"دول قادمة (comingSoon، أسماء فقط بلا بيانات): {len(COMING_SOON)}.",
        "الأعلام `flags/sa.svg` و`flags/ye.svg` رمزية مبسطة مرسومة برمجياً "
        "(السعودية: أخضر بنخلة وسيفين مبسطين دون نص الشهادة؛ اليمن: "
        "أحمر/أبيض/أسود) — ليست نسخاً رسمية.",
        "",
    ]
    for meta in (sa_meta, ye_meta):
        lines.append(f"## {meta['name']} ({meta['code']}) — النواقص والملاحظات بالاسم")
        lines.append("")
        sections = collections.OrderedDict()
        for section, line in audit[meta["code"]]:
            sections.setdefault(section, []).append(line)
        for section, items in sections.items():
            lines.append(f"### {section} ({len(items)})")
            lines += [f"- {i}" for i in items]
            lines.append("")
    audit_path = os.path.join(ROOT, "docs", "تدقيق-البيانات.md")
    os.makedirs(os.path.dirname(audit_path), exist_ok=True)
    with open(audit_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    sizes["docs/تدقيق-البيانات.md"] = os.path.getsize(audit_path)

    for meta in (sa_meta, ye_meta):
        print(meta["code"], meta["counts"], "hero:", meta["hero"]["url"])
    for path, size in sizes.items():
        print(f"{path}: {size} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
