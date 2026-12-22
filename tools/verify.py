#!/usr/bin/env python3
"""Full audit for «رحّال العالم | Rahhal World» — run before every publish.

Checks, naming every missing/broken item individually:
  1. Structure   — expected web/android/docs files present.
  2. JSON        — every data/manifest JSON parses.
  3. Data        — عقد-البيانات.md contract: countries, packs, counts vs
                   actual, unique ids, regions, coordinates, image
                   author/license, sources, no invented prices/ratings
                   (null is fine, out-of-range is not), places with no
                   documented photo listed by name.
  4. Links       — internal href/src/url()/fetch() references and
                   web-manifest icons resolve to real files.
  5. OTA         — update.json hashes/sizes match disk, covers index +
                   data packs, no stale/missing entries.
  6. Secrets     — no passwords/keys/tokens in publishable files;
                   keystore + password file gitignored and untracked.
  7. Android     — package/version/SDK/permissions, OTA mirror repo,
                   __rahhalBack contract on both Java and JS sides.

Usage: python3 tools/verify.py [--strict] [--online]
--online: rate-limited source-link check; stops hard on HTTP 429.
Default: not-yet-built parts (parallel UI/data work) are warnings.
--strict: warnings fail too — use it as the pre-publish gate.
Exit code 1 when errors (or, with --strict, warnings) exist.
"""
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STRICT = "--strict" in sys.argv
errors, warnings, notes = [], [], []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def rel(path):
    return os.path.relpath(path, ROOT)


def exists(relpath):
    return os.path.isfile(os.path.join(ROOT, relpath))


def read(relpath):
    with open(os.path.join(ROOT, relpath), encoding="utf-8", errors="replace") as fh:
        return fh.read()


def load_json(relpath):
    try:
        return json.loads(read(relpath))
    except Exception as exc:  # noqa: BLE001 - report, don't crash the audit
        err(f"JSON غير صالح: {relpath} ({exc})")
        return None


# ---------------------------------------------------------------- structure
EXPECTED = [
    "index.html", "privacy.html", "manifest.webmanifest", "sw.js",
    "data/index.json", "icons/icon.svg", "README.md", ".gitignore",
    "docs/عقد-البيانات.md", "docs/الخطوات.md", "docs/الإصدارات.md",
    "docs/النسخ-والاسترجاع.md",
    "android/AndroidManifest.xml", "android/build-apk.sh",
    "android/src/com/osama/rahhalworld/MainActivity.java",
    "android/src/com/osama/rahhalworld/OtaUpdater.java",
    "tools/make-update-manifest.py", "tools/verify.py",
]
for item in EXPECTED:
    if not exists(item):
        warn(f"ملف مفقود: {item}")
for folder in ("css", "js"):
    base = os.path.join(ROOT, folder)
    files = [f for _d, _s, fs in os.walk(base) for f in fs] if os.path.isdir(base) else []
    if not files:
        warn(f"مجلد فارغ/مفقود: {folder}/ (الواجهة تُبنى بالتوازي)")
if not exists("update.json"):
    warn("ملف مفقود: update.json (يُولّد بـ tools/make-update-manifest.py قبل النشر)")

# --------------------------------------------------------------------- data
counts_report = []
all_categories = set()
all_source_urls = set()


def check_url_hygiene(label, url):
    if not url or not isinstance(url, str):
        return
    if url.startswith("http"):
        all_source_urls.add(url)
    if url.startswith("http://"):
        warn(f"{label}: رابط http غير مشفر: {url}")
    if any(ord(c) > 127 or c == " " for c in url):
        err(f"{label}: رابط فيه عربي/مسافات غير مرمزة: {url}")
index = load_json("data/index.json") if exists("data/index.json") else None
seen_ids = {}
if index is not None:
    countries = index.get("countries") or []
    if not countries:
        err("data/index.json: لا دول في countries")
    for country in countries:
        code = country.get("code", "؟")
        for field in ("code", "name", "nameEn", "capital", "pack"):
            if not country.get(field):
                err(f"data/index.json دولة {code}: حقل مفقود {field}")
        pack_rel = country.get("pack") or f"data/countries/{code}.json"
        if not exists(pack_rel):
            err(f"حزمة دولة مفقودة: {pack_rel} (دولة {code})")
            continue
        pack = load_json(pack_rel)
        if pack is None:
            continue
        if pack.get("code") != code:
            err(f"{pack_rel}: code={pack.get('code')} لا يطابق {code}")
        regions = pack.get("regions") or []
        region_names = {r.get("name") for r in regions}
        for region in regions:
            if not region.get("name"):
                err(f"{pack_rel}: منطقة بلا name")
            if not region.get("sources"):
                err(f"{pack_rel}: منطقة «{region.get('name')}» بلا مصادر خاصة بها (region.sources)")
            for src in region.get("sources") or []:
                check_url_hygiene(f"{code}/region/{region.get('name')}", src.get("url", ""))
            for i, img in enumerate(region.get("images") or []):
                for field in ("url", "author", "license", "sourcePage"):
                    if not img.get(field):
                        err(f"{pack_rel}: منطقة «{region.get('name')}» صورة #{i + 1} ينقصها {field}")
            lat, lng = region.get("lat"), region.get("lng")
            if not (isinstance(lat, (int, float)) and -90 <= lat <= 90
                    and isinstance(lng, (int, float)) and -180 <= lng <= 180):
                err(f"{pack_rel}: إحداثيات منطقة «{region.get('name')}» غير صالحة ({lat},{lng})")
        photos = 0
        for kind in ("landmarks", "hotels", "restaurants"):
            for place in pack.get(kind) or []:
                pid = place.get("id") or "؟"
                label = f"{code}/{kind}/{pid} «{place.get('name', 'بلا اسم')}»"
                if pid in seen_ids:
                    err(f"معرّف مكرر: {label} (سبق في {seen_ids[pid]})")
                seen_ids[pid] = label
                if not place.get("name"):
                    err(f"{label}: name مفقود")
                if place.get("region") and region_names and place["region"] not in region_names:
                    err(f"{label}: region «{place['region']}» ليست من مناطق {code}")
                lat, lng = place.get("lat"), place.get("lng")
                if lat is None or lng is None:
                    warn(f"{label}: إحداثيات مفقودة (lat/lng)")
                elif not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0):
                    err(f"{label}: إحداثيات غير صالحة ({lat},{lng})")
                images = place.get("images") or []
                photos += len(images)
                if not images:
                    warn(f"{label}: بلا صورة موثقة")
                if place.get("category"):
                    all_categories.add(place["category"])
                for i, img in enumerate(images):
                    for field in ("url", "author", "license", "sourcePage"):
                        if not img.get(field):
                            err(f"{label}: صورة #{i + 1} ينقصها {field}")
                    check_url_hygiene(label, img.get("url", ""))
                    check_url_hygiene(label, img.get("sourcePage", ""))
                if not place.get("sources"):
                    err(f"{label}: بلا أي مصدر موثق")
                for src in place.get("sources") or []:
                    if not str(src.get("url", "")).startswith("http"):
                        err(f"{label}: مصدر بلا رابط صالح: {src}")
                    check_url_hygiene(label, src.get("url", ""))
                check_url_hygiene(label, place.get("officialUrl") or "")
                price = place.get("pricePerNight")
                if price is not None and not (isinstance(price, (int, float)) and price >= 0):
                    err(f"{label}: pricePerNight غير صالح: {price}")
                rating = place.get("googleRating")
                if rating is not None and not (isinstance(rating, (int, float)) and 0 <= rating <= 5):
                    err(f"{label}: googleRating خارج 0-5: {rating}")
                stars = place.get("stars")
                if stars is not None and not (isinstance(stars, (int, float)) and 1 <= stars <= 5):
                    err(f"{label}: stars خارج 1-5: {stars}")
                for room in place.get("rooms") or []:
                    rp = room.get("price")
                    if rp is not None and not (isinstance(rp, (int, float)) and rp >= 0):
                        err(f"{label}: سعر غرفة «{room.get('name')}» غير صالح: {rp}")
        actual = {"landmarks": len(pack.get("landmarks") or []),
                  "hotels": len(pack.get("hotels") or []),
                  "restaurants": len(pack.get("restaurants") or []),
                  "regions": len(regions), "photos": photos}
        declared = country.get("counts") or {}
        for key, value in actual.items():
            if declared.get(key) is not None and declared[key] != value:
                err(f"data/index.json دولة {code}: counts.{key}={declared[key]} "
                    f"والفعلي {value}")
        counts_report.append(f"{code}: {actual['landmarks']} معلم، {actual['hotels']} فندق، "
                             f"{actual['restaurants']} مطعم، {actual['regions']} منطقة، {actual['photos']} صورة")
        hero = country.get("hero") or {}
        if hero and not (hero.get("author") and hero.get("license")):
            err(f"data/index.json دولة {code}: hero بلا author/license")
    for soon in index.get("comingSoon") or []:
        for field in ("code", "name", "region"):
            if not soon.get(field):
                err(f"comingSoon {soon}: حقل مفقود {field}")
        if soon.get("code") and exists(f"data/countries/{soon['code']}.json"):
            warn(f"comingSoon {soon['code']}: توجد حزمة بيانات رغم أنها «قادمة»")
    notes.append("أعداد البيانات: " + ("؛ ".join(counts_report) or "لا دول بعد"))
    notes.append(f"دول قادمة (comingSoon): {len(index.get('comingSoon') or [])}")

# every other JSON under data/ must at least parse
for dirpath, _dirs, names in os.walk(os.path.join(ROOT, "data")):
    for name in names:
        if name.endswith(".json"):
            path = rel(os.path.join(dirpath, name))
            if path != "data/index.json":
                load_json(path)

# -------------------------------------------------------------------- links
def check_ref(source, ref):
    ref = ref.split("?")[0].split("#")[0].strip()
    if not ref or "${" in ref or ref.startswith(
            ("http://", "https://", "data:", "mailto:", "tel:",
             "javascript:", "//")):
        return
    target = os.path.normpath(os.path.join(os.path.dirname(source), ref))
    if ref.endswith("/"):  # directory prefix used to build pack URLs
        if not os.path.isdir(os.path.join(ROOT, target)):
            err(f"رابط داخلي مكسور: {source} -> {ref} (المجلد مفقود: {target})")
        return
    if not exists(target):
        err(f"رابط داخلي مكسور: {source} -> {ref} (المفقود: {target})")


for page in ("index.html", "privacy.html"):
    if exists(page):
        for ref in re.findall(r'(?:href|src)\s*=\s*["\']([^"\']+)["\']', read(page)):
            check_ref(page, ref)
for dirpath, _dirs, names in os.walk(os.path.join(ROOT, "css")):
    for name in names:
        if name.endswith(".css"):
            path = rel(os.path.join(dirpath, name))
            for ref in re.findall(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)', read(path)):
                check_ref(path, ref)
for dirpath, _dirs, names in os.walk(os.path.join(ROOT, "js")):
    for name in names:
        if name.endswith(".js"):
            path = rel(os.path.join(dirpath, name))
            for ref in re.findall(r'["\']((?:data|css|js|icons|flags)/[^"\']+)["\']', read(path)):
                check_ref("index.html", ref)  # resolved from app root
if exists("manifest.webmanifest"):
    manifest = load_json("manifest.webmanifest")
    if manifest:
        for icon in manifest.get("icons") or []:
            if icon.get("src"):
                check_ref("manifest.webmanifest", icon["src"])
        if manifest.get("start_url"):
            check_ref("manifest.webmanifest", manifest["start_url"])

# ---------------------------------------------------------------------- OTA
if exists("update.json"):
    ota = load_json("update.json")
    if ota:
        listed = {}
        for entry in ota.get("files") or []:
            path = entry.get("path", "")
            listed[path] = entry
            if not exists(path):
                err(f"update.json: ملف مدرج غير موجود على القرص: {path}")
                continue
            with open(os.path.join(ROOT, path), "rb") as fh:
                data = fh.read()
            if hashlib.sha256(data).hexdigest() != entry.get("sha256"):
                err(f"update.json: sha256 لا يطابق {path} (أعد توليد المانيفست)")
            if len(data) != entry.get("bytes"):
                err(f"update.json: bytes لا يطابق {path}")
        for required in ("index.html", "data/index.json"):
            if exists(required) and required not in listed:
                err(f"update.json: {required} غير مدرج في OTA")
        if index:
            for country in index.get("countries") or []:
                pack = country.get("pack")
                if pack and exists(pack) and pack not in listed:
                    err(f"update.json: حزمة {pack} غير مدرجة في OTA")
        notes.append(f"OTA: version={ota.get('version')}، {len(listed)} ملفاً")

# ------------------------------------------------------------------ secrets
SECRET_PATTERNS = [
    (r"BEGIN (?:RSA |EC )?PRIVATE KEY", "مفتاح خاص PEM"),
    (r"ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}", "توكن GitHub"),
    (r"AKIA[0-9A-Z]{16}", "مفتاح AWS"),
    (r"sbp_[A-Za-z0-9]{20,}", "توكن Supabase إداري"),
    (r"service_role[\"']?\s*[:=]\s*[\"'][A-Za-z0-9._-]{20,}", "مفتاح service_role"),
    (r"(?:--ks-pass|--key-pass)\s+pass:\S+", "كلمة مرور توقيع نصية في سكربت"),
    (r"(?:-storepass|-keypass)\s+(?!\$|env:)[^\s\"']+", "كلمة مرور keytool نصية"),
    (r"(?i)(?:password|passwd)\s*[:=]\s*[\"'][^\"'$\s]{4,}[\"']", "كلمة مرور نصية"),
]
SCAN_DIRS = ["css", "js", "data", "icons", "flags", "docs", "tools",
             "android/src"]
SCAN_FILES = ["index.html", "privacy.html", "sw.js", "manifest.webmanifest",
              "README.md", "android/AndroidManifest.xml", "android/build-apk.sh"]
scan = [f for f in SCAN_FILES if exists(f)]
for folder in SCAN_DIRS:
    for dirpath, _dirs, names in os.walk(os.path.join(ROOT, folder)):
        for name in names:
            if os.path.splitext(name)[1].lower() in (
                    ".html", ".css", ".js", ".json", ".md", ".py", ".sh",
                    ".java", ".xml", ".svg", ".txt", ".webmanifest"):
                scan.append(rel(os.path.join(dirpath, name)))
for path in sorted(set(scan)):
    if path == "tools/verify.py":
        continue  # contains the patterns themselves
    text = read(path)
    for pattern, label in SECRET_PATTERNS:
        for match in re.finditer(pattern, text):
            line = text[:match.start()].count("\n") + 1
            err(f"سر محتمل ({label}): {path}:{line}")
if exists(".gitignore"):
    ignore = read(".gitignore")
    for needle, label in (("*.keystore", "keystore"), (".keystore-pass", "ملف كلمة المرور"),
                          ("*.apk", "APK"), ("android/build", "مخرجات البناء"),
                          ("android/assets", "أصول مولدة")):
        if needle not in ignore:
            err(f".gitignore: لا يستثني {label} ({needle})")
if os.path.isdir(os.path.join(ROOT, ".git")):
    tracked = subprocess.run(["git", "-C", ROOT, "ls-files"],
                             capture_output=True, text=True).stdout.splitlines()
    for path in tracked:
        if path.endswith((".keystore", ".apk", ".aab")) or ".keystore-pass" in path:
            err(f"ملف حساس متعقَّب في git: {path}")

# ------------------------------------------------------------------ android
if exists("android/AndroidManifest.xml"):
    man = read("android/AndroidManifest.xml")
    cfg = read("js/config.js") if exists("js/config.js") else ""
    ver_m = re.search(r'version:\s*"([0-9]+\.[0-9]+\.[0-9]+)"', cfg)
    code_m = re.search(r'android:versionCode="([0-9]+)"', man)
    if not ver_m:
        err("js/config.js: لا رقم إصدار بصيغة MAJOR.MINOR.PATCH")
    elif f'android:versionName="{ver_m.group(1)}"' not in man:
        err(f"AndroidManifest.xml: versionName لا يطابق config.js ({ver_m.group(1)})")
    if not code_m or int(code_m.group(1)) < 100:
        err("AndroidManifest.xml: versionCode مفقود أو أقل من 100")
    for needle, label in (('package="com.osama.rahhalworld"', "الحزمة com.osama.rahhalworld"),
                          ('android:minSdkVersion="24"', "minSdk 24"),
                          ('android:targetSdkVersion="36"', "targetSdk 36"),
                          ("android.permission.INTERNET", "إذن الإنترنت"),
                          ("ACCESS_FINE_LOCATION", "إذن الموقع"),
                          ("POST_NOTIFICATIONS", "إذن الإشعارات")):
        if needle not in man:
            err(f"AndroidManifest.xml: ينقص {label}")
if exists("android/src/com/osama/rahhalworld/OtaUpdater.java"):
    ota_java = read("android/src/com/osama/rahhalworld/OtaUpdater.java")
    if "osama-t-alosaimi.github.io/rahhal-world/" not in ota_java:
        err("OtaUpdater.java: رابط OTA ليس Pages لرحّال العالم")
    if "SHA-256" not in ota_java:
        err("OtaUpdater.java: لا تحقق SHA-256")
if exists("android/src/com/osama/rahhalworld/MainActivity.java"):
    main_java = read("android/src/com/osama/rahhalworld/MainActivity.java")
    if "__rahhalBack" not in main_java:
        err("MainActivity.java: عقد زر الرجوع __rahhalBack مفقود")
    js_text = ""
    for dirpath, _dirs, names in os.walk(os.path.join(ROOT, "js")):
        for name in names:
            if name.endswith(".js"):
                js_text += read(rel(os.path.join(dirpath, name)))
    if js_text and "__rahhalBack" not in js_text:
        err("js/: الواجهة لا تعرّف window.__rahhalBack (زر رجوع الهاتف لن يرجع خطوة)")


# --------------------------------------------------------------------- i18n
def js_block_keys(text, header, closer=None):
    m = re.search(re.escape(header), text)
    if not m:
        return set()
    depth, i, in_str = 1, m.end(), False
    while i < len(text) and depth:
        ch = text[i]
        if in_str:
            if ch == "\\":
                i += 1
            elif ch == '"':
                in_str = False
        elif ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        i += 1
    block = text[m.end():i]
    return set(re.findall(r'(?:^|[,{\n])\s*"?([A-Za-z][A-Za-z0-9]*)"?\s*:', block))


if exists("js/i18n.js") and exists("js/app.js"):
    i18n_text, app_text = read("js/i18n.js"), read("js/app.js")
    union = (js_block_keys(app_text, "\n  ar: {", "\n  },")
             | js_block_keys(app_text, "\n  en: {", "\n  },")
             | js_block_keys(i18n_text, "\n    ar: {", "\n    },")
             | js_block_keys(i18n_text, "\n    en: {", "\n    },"))
    for lang in ("fr", "es", "ur", "zh"):
        have = js_block_keys(i18n_text, f"\n    {lang}: {{", "\n    },")
        for key in sorted(union - have):
            err(f"i18n: مفتاح «{key}» مفقود في {lang}")
    cat_region = i18n_text[i18n_text.index("categories:"):] if "categories:" in i18n_text else ""
    translated = {}
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)": \{ en: "((?:[^"\\]|\\.)*)", fr: "((?:[^"\\]|\\.)*)", '
                         r'es: "((?:[^"\\]|\\.)*)", ur: "((?:[^"\\]|\\.)*)", zh: "((?:[^"\\]|\\.)*)" \}',
                         cat_region):
        translated[json.loads(f'"{m.group(1)}"')] = m.groups()[1:]
    for cat in sorted(all_categories):
        if cat not in translated or not all(translated[cat]):
            err(f"i18n: تصنيف «{cat}» غير مترجم في كل اللغات (en/fr/es/ur/zh)")
    notes.append(f"i18n: {len(union)} مفتاحاً أساسياً، تصنيفات مترجمة "
                 f"{sum(1 for c in all_categories if c in translated)}/{len(all_categories)}")

# ------------------------------------------------------------------- offers
if exists("data/offers.json"):
    offers_doc = load_json("data/offers.json") or {}
    known = {c.get("code") for c in (index or {}).get("countries") or []} | {"global"}
    import datetime
    today = datetime.date.today().isoformat()
    for offer in offers_doc.get("offers") or []:
        oid = offer.get("id") or "؟"
        for field in ("id", "title", "country"):
            if not offer.get(field):
                err(f"offers: عرض {oid} ينقصه {field}")
        oc = str(offer.get("country", "")).lower()
        if oc != "global" and not re.fullmatch(r"[a-z]{2}", oc):
            err(f"offers: عرض {oid} رمز دولة غير صالح «{offer.get('country')}»")
        for field in ("starts", "ends"):
            value = offer.get(field)
            if value and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(value)):
                err(f"offers: عرض {oid} تاريخ {field} غير صالح: {value}")
        if offer.get("active") is not False and offer.get("ends") and offer["ends"] < today:
            warn(f"offers: عرض {oid} منتهٍ ({offer['ends']}) وما زال active")
        check_url_hygiene(f"offers/{oid}", offer.get("branchUrl") or "")

# ------------------------------------------------- online link check (opt-in)
if "--online" in sys.argv:
    # Optional, rate-limited. Stops immediately on HTTP 429 (provider limit):
    # never retry around a 429. Only 404/410 count as dead; 403/connection
    # errors are usually bot protection and are reported as unverified.
    import time
    import urllib.error
    import urllib.request
    dead = unverified = checked = 0
    for url in sorted(all_source_urls):
        req = urllib.request.Request(url, method="HEAD", headers={
            "User-Agent": "RahhalWorld-verify/1.0 (link audit; contact via app)"})
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                status = resp.status
        except urllib.error.HTTPError as exc:
            status = exc.code
        except Exception:
            status = 0
        checked += 1
        if status == 429:
            err(f"online: توقف فوري عند 429 (حد مزود) بعد {checked} رابطاً: {url}")
            break
        if status in (404, 410):
            dead += 1
            err(f"online: رابط مصدر ميت {status}: {url}")
        elif status == 0 or status >= 400:
            unverified += 1
            warn(f"online: لم يتحقق ({status}): {url}")
        time.sleep(0.35)
    notes.append(f"online: فُحص {checked} رابطاً، ميت {dead}، غير متحقق {unverified}")

# ------------------------------------------------------------------- report
for note in notes:
    print(f"ℹ {note}")
for msg in warnings:
    print(f"⚠ {msg}")
for msg in errors:
    print(f"✗ {msg}")
print(f"\nالنتيجة: {len(errors)} خطأ، {len(warnings)} تحذير"
      + (" (وضع --strict: التحذيرات تُفشل الفحص)" if STRICT else ""))
sys.exit(1 if errors or (STRICT and warnings) else 0)
