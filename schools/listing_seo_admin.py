import copy
import json
from urllib.parse import parse_qsl, urlencode, urlparse

from django.contrib import admin
from django.core.paginator import Paginator
from django.db.models import Count, Q
from django.http import JsonResponse
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .editorial_defaults import DEFAULT_CATEGORY_HELPLINES, DEFAULT_LISTING_EDITORIAL, merge_listing_editorial
from .models import CMSPage, LocationPage, School, SchoolFAQ, SchoolHighlight
from .site_studio_admin import get_site_settings

DEFAULT_LISTING_TEMPLATES = {
    "global": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "h1Template": "Best {type} Schools in {location} {year}",
        "heroDescriptionTemplate": "Looking for the best {type} schools in {location}? VidyaVista lists {count}+ {type} schools in {location}. Compare boards, annual fees, facilities, parent reviews and enquire directly for {year} admission.",
        "buttonText": "Open the full list →",
        "buttonLink": "",
        "jumpLabel": "Jump to",
        "genderHeading": "{type} Schools in {location} by gender",
        "genderSubtext": "Boys only, girls only or co-ed campuses.",
        "feesHeading": "{type} Schools in {location} by annual fees",
        "feesSubtext": "Annual tuition bands. Fees are indicative.",
        "boardHeading": "{type} Schools in {location} by board",
        "boardSubtext": "CBSE, ICSE, IB, Cambridge, State Board and more.",
        "placeHeading": "{type} Schools in {location} by area",
        "placeSubtext": "Browse campuses by city or neighbourhood.",
        "metaTitleTemplate": "Best {type} Schools in {location} {year} | VidyaVista",
        "metaDescriptionTemplate": "Compare {count}+ {type} schools in {location} by fees, board, gender and facilities.",
        "schoolSeoTitleTemplate": "{school_name}, {city} – Fees, Admission {year} & Reviews",
        "schoolSeoDescTemplate": "{school_name} is a {board} {type} in {area}, {city}. Compare fees, facilities, admission process and parent reviews.",
        "extraSections": [],
        "typeLabel": "",
        "topHeading": "Top 10 {type} Schools in {location}",
        "topCount": 10,
        "aboutHeading": "About {type} Schools in {location}",
        "aboutBody": "",
        "highlightsHeading": "Key highlights of {type} Schools in {location}",
        "highlights": [],
        "faqHeading": "FAQs about {type} Schools in {location}",
        "faqs": [],
        "reviewsHeading": "Reviews of {type} Schools in {location}",
        "regionHeading": "{type} Schools in {location} by state or region",
        "regionSubtext": "Pick a state to see its schools.",
        "cityHeading": "{type} Schools in {location} by city",
        "citySubtext": "Schools grouped by the city they are in.",
        "areaHeading": "{type} Schools in {location} by area",
        "areaSubtext": "Neighbourhoods and localities in this city.",
        "blocks": {"top": True, "about": True, "highlights": True, "reviews": True, "faqs": True, "sections": True},
        "sections": {"gender": True, "fees": True, "board": True, "region": True, "city": True, "area": True},
    },
    "boarding": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "buttonText": "Open the full list →",
    },
    "day": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "buttonText": "Open the full list →",
    },
    "engineering": {
        "pill": "FIND TOP ENGINEERING COLLEGES",
        "countTemplate": "{count} colleges",
        "typeLabel": "Engineering",
        "h1Template": "Best {type} Colleges in {location} {year}",
        "heroDescriptionTemplate": "Looking for the best {type} colleges in {location}? VidyaVista lists {count}+ {type} colleges in {location}. Compare fees, entrance exams (JEE Main, GATE, State CETs), placement packages, and enquire directly for {year} admission.",
        "buttonText": "Open the full list →",
        "metaTitleTemplate": "Best {type} Colleges in {location} {year} | VidyaVista",
        "metaDescriptionTemplate": "Compare {count}+ {type} colleges in {location} by fees, entrance exams, placements, and student reviews on VidyaVista.",
        "topHeading": "Top 10 {type} Colleges in {location}",
        "topCount": 10,
        "aboutHeading": "About {type} Colleges in {location}",
        "aboutBody": "",
        "highlightsHeading": "Key highlights of {type} Colleges in {location}",
        "highlights": [],
        "faqHeading": "FAQs about {type} Colleges in {location}",
        "faqs": [],
    },
    "management": {
        "pill": "FIND TOP MBA & PGDM COLLEGES",
        "countTemplate": "{count} colleges",
        "typeLabel": "Management",
        "h1Template": "Best {type} Colleges in {location} {year}",
        "heroDescriptionTemplate": "Explore top {type} (MBA/PGDM) colleges in {location}. VidyaVista lists {count}+ {type} colleges in {location}. Compare CAT, MAT, XAT & State ICET cutoffs, fees, average CTC packages, and apply for {year} admission.",
        "buttonText": "Open the full list →",
        "metaTitleTemplate": "Best {type} Colleges in {location} {year} | VidyaVista",
        "metaDescriptionTemplate": "Compare {count}+ {type} colleges in {location} by CAT/MAT/ICET exams, fees, ROI, and placement reviews on VidyaVista.",
        "topHeading": "Top 10 {type} Colleges in {location}",
        "topCount": 10,
        "aboutHeading": "About {type} Colleges in {location}",
        "aboutBody": "",
        "highlightsHeading": "Key highlights of {type} Colleges in {location}",
        "highlights": [],
        "faqHeading": "FAQs about {type} Colleges in {location}",
        "faqs": [],
    },
}

TEMPLATE_KEYS = ("global", "boarding", "day", "engineering", "management")


def normalize_listing_url(raw_url):
    u = (raw_url or "").strip()
    if not u:
        return "/schools"
    parsed = urlparse(u)
    path = parsed.path or "/schools"
    if not path.startswith("/"):
        path = "/" + path
    if len(path) > 1 and path.endswith("/"):
        path = path[:-1]
    if parsed.query:
        pairs = sorted((k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=False) if v.strip())
        if pairs:
            return f"{path}?{urlencode(pairs)}"
    return path


def _get_registry_page():
    page, _ = CMSPage.objects.get_or_create(
        slug="listing-seo-registry",
        defaults={
            "title": "Listing & Below-Listing SEO Registry",
            "category": "explore",
            "sections": {"__templates__": copy.deepcopy(DEFAULT_LISTING_TEMPLATES)},
            "is_published": True,
        },
    )
    if not isinstance(page.sections, dict):
        page.sections = {"__templates__": copy.deepcopy(DEFAULT_LISTING_TEMPLATES)}
    return page


def _merge(base, extra):
    for key, val in (extra or {}).items():
        if isinstance(val, dict) and isinstance(base.get(key), dict):
            base[key] = {**base[key], **val}
        else:
            base[key] = val
    return base


def _get_templates(registry):
    raw_t = registry.get("__templates__") if isinstance(registry.get("__templates__"), dict) else {}
    out = copy.deepcopy(DEFAULT_LISTING_TEMPLATES)
    for k in TEMPLATE_KEYS:
        if isinstance(raw_t.get(k), dict):
            _merge(out[k], raw_t[k])
    out["_saved"] = [k for k in raw_t.get("_saved", []) if k in TEMPLATE_KEYS] if isinstance(raw_t.get("_saved"), list) else []
    return out


def _get_editorial(registry):
    return merge_listing_editorial(registry.get("__editorial__"))


def _get_helplines_payload():
    _, cfg = get_site_settings()
    bs = cfg.get("basicSettings") if isinstance(cfg.get("basicSettings"), dict) else {}
    fallback = (bs.get("listingCallNumber") or "+91 88289 12891").strip() or "+91 88289 12891"
    return {
        "boarding": (bs.get("boardingPhone") or DEFAULT_CATEGORY_HELPLINES["boarding"]["phone"] or fallback).strip(),
        "day": (bs.get("dayPhone") or DEFAULT_CATEGORY_HELPLINES["day"]["phone"] or fallback).strip(),
        "engineering": (bs.get("engineeringPhone") or DEFAULT_CATEGORY_HELPLINES["engineering"]["phone"] or fallback).strip(),
        "management": (bs.get("managementPhone") or DEFAULT_CATEGORY_HELPLINES["management"]["phone"] or fallback).strip(),
        "whatsapp": (bs.get("listingWhatsappNumber") or "918828912891").strip(),
    }


def _save_helplines_payload(data):
    page, cfg = get_site_settings()
    bs = dict(cfg.get("basicSettings") or {})
    mapping = {
        "boarding": "boardingPhone",
        "day": "dayPhone",
        "engineering": "engineeringPhone",
        "management": "managementPhone",
        "whatsapp": "listingWhatsappNumber",
    }
    for k, field in mapping.items():
        if k in (data or {}) and isinstance(data.get(k), str):
            val = data[k].strip()
            if k == "whatsapp":
                val = "".join(ch for ch in val if ch.isdigit())
            if val:
                bs[field] = val
    cfg["basicSettings"] = bs
    page.sections = cfg
    page.is_published = True
    page.save()
    return _get_helplines_payload()


PREVIEW_TYPES = [
    ("Boarding School", "boarding"),
    ("Day", "day"),
    ("Engineering", "engineering"),
    ("Management", "management"),
]


def _locations_json():
    """States and cities that have active schools OR published engineering/management colleges."""
    states_map = {}
    cities_map = {}

    def bump(bucket, loc_name, key, cnt):
        if not loc_name:
            return
        item = bucket.setdefault(loc_name, {"name": loc_name, "counts": {}})
        item["counts"][key] = int(item["counts"].get(key, 0) or 0) + int(cnt or 0)

    for r in School.objects.filter(isActive=True).exclude(state="").values("state", "type").annotate(n=Count("id")):
        if r["type"] != "Play School":
            bump(states_map, r["state"], r["type"], r["n"])
    for r in School.objects.filter(isActive=True).exclude(city="").values("city", "type").annotate(n=Count("id")):
        if r["type"] != "Play School":
            bump(cities_map, r["city"], r["type"], r["n"])

    try:
        from colleges.models import College
        for sec_label, sec_slug in (("Engineering", "engineering"), ("Management", "management")):
            c_qs = College.objects.filter(status="published").filter(
                Q(sections__icontains=sec_slug) | Q(streams__icontains=sec_label)
            )
            for r in c_qs.exclude(state="").values("state").annotate(n=Count("id")):
                bump(states_map, r["state"], sec_label, r["n"])
            for r in c_qs.exclude(city="").values("city").annotate(n=Count("id")):
                bump(cities_map, r["city"], sec_label, r["n"])
    except Exception:
        pass

    return {
        "states": sorted(states_map.values(), key=lambda x: x["name"]),
        "cities": sorted(cities_map.values(), key=lambda x: x["name"]),
    }


def _school_row_json(s):
    prof = s.profile if isinstance(s.profile, dict) else {}
    faqs = s.faqs if isinstance(s.faqs, list) else []
    hls = s.highlights if isinstance(s.highlights, list) else []
    return {
        "id": s.pk,
        "schoolId": s.school_id or s.pk,
        "slug": s.slug,
        "name": s.name,
        "city": s.city,
        "state": s.state,
        "area": s.area,
        "board": s.board,
        "type": s.type,
        "seoTitle": prof.get("metaTitle", ""),
        "seoDescription": prof.get("metaDescription", ""),
        "heroTitle": prof.get("heroTitle", ""),
        "heroDescription": prof.get("heroDescription", ""),
        "about": s.about or "",
        "highlights": hls,
        "faqs": [{"q": f.get("q", f.get("question", "")), "a": f.get("a", f.get("answer", ""))} for f in faqs if isinstance(f, dict)],
    }


def _schools_page_json(q="", stype="", page_num=1, per_page=25):
    qs = School.objects.filter(isActive=True).exclude(type="Play School").order_by("name")
    if stype:
        qs = qs.filter(type__iexact=stype)
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q) | Q(board__icontains=q))
    paginator = Paginator(qs, per_page)
    page_obj = paginator.get_page(page_num)
    return {
        "items": [_school_row_json(s) for s in page_obj.object_list],
        "page": page_obj.number,
        "numPages": paginator.num_pages,
        "total": paginator.count,
    }


def listing_seo_studio_view(request):
    page = _get_registry_page()
    registry = dict(page.sections or {})

    if request.method == "GET" and request.GET.get("mode") == "locations":
        return JsonResponse({"ok": True, **_locations_json()})

    if request.method == "GET" and request.GET.get("mode") == "schools":
        q = (request.GET.get("q") or "").strip()
        stype = (request.GET.get("type") or "").strip()
        try:
            pnum = int(request.GET.get("page") or 1)
        except ValueError:
            pnum = 1
        return JsonResponse({"ok": True, **_schools_page_json(q, stype, pnum)})

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        action = payload.get("action", "save")

        if action == "save_template":
            t_key = payload.get("templateKey")
            if t_key not in TEMPLATE_KEYS:
                return JsonResponse({"ok": False, "error": "Unknown templateKey"}, status=400)
            templates = _get_templates(registry)
            templates[t_key] = payload.get("data") or {}
            templates["_saved"] = sorted(set(templates.get("_saved", [])) | {t_key})
            registry["__templates__"] = templates
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Saved "{t_key}" default SEO template (applied site-wide)!', "templates": templates})

        if action == "save_school_seo":
            sid = payload.get("id")
            school = School.objects.filter(pk=sid).first()
            if not school:
                return JsonResponse({"ok": False, "error": "School not found"}, status=404)
            data = payload.get("data") or {}
            prof = dict(school.profile or {}) if isinstance(school.profile, dict) else {}
            prof["metaTitle"] = (data.get("seoTitle") or "").strip()
            prof["metaDescription"] = (data.get("seoDescription") or "").strip()
            prof["heroTitle"] = (data.get("heroTitle") or "").strip()
            prof["heroDescription"] = (data.get("heroDescription") or "").strip()
            school.profile = prof
            school.about = data.get("about") or ""

            hls = [str(x).strip() for x in (data.get("highlights") or []) if str(x).strip()]
            school.highlights = hls

            raw_faqs = data.get("faqs") or []
            clean_faqs = [
                {"q": (f.get("q") or "").strip(), "a": (f.get("a") or "").strip()}
                for f in raw_faqs if isinstance(f, dict) and ((f.get("q") or "").strip() or (f.get("a") or "").strip())
            ]
            school.faqs = clean_faqs
            school.save()

            SchoolHighlight.objects.filter(school=school).delete()
            for idx, txt in enumerate(hls):
                SchoolHighlight.objects.create(school=school, text=txt[:300], order=idx)

            SchoolFAQ.objects.filter(school=school).delete()
            for idx, f in enumerate(clean_faqs):
                SchoolFAQ.objects.create(school=school, question=f["q"][:300], answer=f["a"], order=idx)

            return JsonResponse({"ok": True, "message": f'Saved SEO & content for "{school.name}"!', "school": _school_row_json(school)})

        if action == "save_editorial":
            ed = merge_listing_editorial(payload.get("data"))
            registry["__editorial__"] = ed
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": "Saved category editorial guides!", "editorial": ed})

        if action == "reset_editorial":
            cat = (payload.get("category") or "").strip()
            pos = (payload.get("position") or "").strip()
            cur = _get_editorial(registry)
            if cat in ("boarding", "day", "engineering", "management") and pos in ("top", "bottom"):
                bucket = "topByCategory" if pos == "top" else "bottomByCategory"
                cur[bucket][cat] = DEFAULT_LISTING_EDITORIAL[bucket][cat]
            else:
                cur = copy.deepcopy(DEFAULT_LISTING_EDITORIAL)
            registry["__editorial__"] = cur
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": "Reset editorial guide to VidyaVista default!", "editorial": cur})

        if action == "save_helplines":
            saved_hl = _save_helplines_payload(payload.get("data") or {})
            return JsonResponse({"ok": True, "message": "Saved category admission helpline numbers!", "helplines": saved_hl})

        url_key = normalize_listing_url(payload.get("url"))

        if action == "delete":
            registry.pop(url_key, None)
            page.sections = registry
            page.save()
            return JsonResponse({"ok": True, "message": f"Removed override for {url_key}", "registry": {k: v for k, v in registry.items() if k not in ("__templates__", "__editorial__")}})

        if action == "save":
            entry = payload.get("data") or {}
            entry["url"] = url_key
            registry[url_key] = entry
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f"Saved SEO & content for {url_key}!", "registry": {k: v for k, v in registry.items() if k not in ("__templates__", "__editorial__")}})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    templates = _get_templates(registry)
    editorial = _get_editorial(registry)
    helplines = _get_helplines_payload()
    schools_init = _schools_page_json("", "", 1, 25)
    context = {
        **admin.site.each_context(request),
        "title": "Listing SEO & Editorial Studio (Guides, Helplines, Templates & Per-Institution SEO)",
        "templates_json": json.dumps(templates),
        "editorial_json": json.dumps(editorial),
        "editorial_defaults_json": json.dumps(DEFAULT_LISTING_EDITORIAL),
        "helplines_json": json.dumps(helplines),
        "schools_init_json": json.dumps(schools_init),
        "overrides_json": json.dumps({k: v for k, v in registry.items() if k not in ("__templates__", "__editorial__")}),
        "locations_json": json.dumps(_locations_json()),
    }
    return render(request, "admin/schools/listing_seo_studio.html", context)


@api_view(["GET"])
@permission_classes([AllowAny])
def listing_seo_lookup(request):
    """GET /api/listing-seo/?url=/schools?type=Engineering&state=Andhra+Pradesh"""
    raw_url = request.GET.get("url") or "/schools"
    norm = normalize_listing_url(raw_url)
    page = CMSPage.objects.filter(slug="listing-seo-registry").first()
    registry = page.sections if page and isinstance(page.sections, dict) else {}
    entry = registry.get(norm)
    if not entry and "?" in norm:
        parsed = urlparse(norm)
        qparams = dict(parse_qsl(parsed.query))
        t_val = (qparams.get("type") or "").strip().lower()
        if "engineering" in t_val:
            entry = registry.get("/schools?type=Engineering")
        elif "management" in t_val:
            entry = registry.get("/schools?type=Management")
        if not entry:
            entry = registry.get(parsed.path or "/schools")
    templates = _get_templates(registry)
    editorial = _get_editorial(registry)
    helplines = _get_helplines_payload()
    return Response({"ok": True, "url": norm, "data": entry or None, "templates": templates, "editorial": editorial, "helplines": helplines})
