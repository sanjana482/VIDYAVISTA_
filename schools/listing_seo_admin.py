import copy
import json
from urllib.parse import parse_qsl, urlencode, urlparse

from django.contrib import admin
from django.core.paginator import Paginator
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import CMSPage, LocationPage, School, SchoolFAQ, SchoolHighlight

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
        # ---- listing page content blocks (state / city landing pages) ----
        # {type} is replaced by "typeLabel" when it is filled, else by Boarding / Day / Play.
        "typeLabel": "",
        "topHeading": "Top {type} Schools in {location}",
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
        # show / hide: true = shown. A per-URL override can say "show", "hide" or "inherit".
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
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "buttonText": "Open the full list →",
    },
}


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
    """Shallow update, but the nested show/hide dicts ("blocks", "sections") are merged key by key."""
    for key, val in (extra or {}).items():
        if isinstance(val, dict) and isinstance(base.get(key), dict):
            base[key] = {**base[key], **val}
        else:
            base[key] = val
    return base


def _get_templates(registry):
    raw_t = registry.get("__templates__") if isinstance(registry.get("__templates__"), dict) else {}
    out = copy.deepcopy(DEFAULT_LISTING_TEMPLATES)
    for k in ("global", "boarding", "day", "play"):
        if isinstance(raw_t.get(k), dict):
            _merge(out[k], raw_t[k])
    # which templates the admin has really saved with "Apply". The website uses a template only after that,
    # so opening the studio never changes live SEO by itself.
    out["_saved"] = [k for k in raw_t.get("_saved", []) if k in ("global", "boarding", "day", "play")] if isinstance(raw_t.get("_saved"), list) else []
    return out


# Page types the studio can preview, in the same words the website uses.
PREVIEW_TYPES = [("Boarding School", "boarding"), ("Day", "day"), ("Engineering & Management", "play")]


def _locations_json():
    """States and cities that actually have active schools, with a count per school type (for the preview picker)."""
    from django.db.models import Count

    def build(field):
        rows = (
            School.objects.filter(isActive=True)
            .exclude(**{field: ""})
            .values(field, "type")
            .annotate(n=Count("id"))
        )
        out = {}
        for r in rows:
            item = out.setdefault(r[field], {"name": r[field], "counts": {}})
            item["counts"][r["type"]] = r["n"]
        return sorted(out.values(), key=lambda x: x["name"])

    return {"states": build("state"), "cities": build("city")}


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
        "type": s.type,
        "board": s.board,
        "seoTitle": prof.get("metaTitle") or "",
        "seoDescription": prof.get("metaDescription") or "",
        "heroTitle": prof.get("heroTitle") or "",
        "heroDescription": prof.get("heroDescription") or "",
        "about": s.about or "",
        "highlights": [str(x) for x in hls if str(x).strip()],
        "faqs": [
            {"q": f.get("q") or f.get("question") or "", "a": f.get("a") or f.get("answer") or ""}
            for f in faqs if isinstance(f, dict)
        ],
    }


def _schools_page_json(q="", stype="", page_num=1, per_page=25):
    qs = School.objects.filter(isActive=True).order_by("-isFeatured", "-rating", "name")
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q) | Q(area__icontains=q))
    if stype:
        qs = qs.filter(type=stype)
    paginator = Paginator(qs, per_page)
    pg = paginator.get_page(page_num)
    return {
        "items": [_school_row_json(s) for s in pg.object_list],
        "page": pg.number,
        "numPages": paginator.num_pages,
        "total": paginator.count,
    }


def listing_seo_studio_view(request):
    page = _get_registry_page()
    registry = dict(page.sections or {})

    if request.method == "GET" and request.GET.get("mode") == "locations":
        return JsonResponse({"ok": True, **_locations_json()})

    # AJAX schools list search/pagination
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
            if t_key not in ("global", "boarding", "day", "play"):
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

            # Sync inline tables for Django SchoolAdmin consistency
            SchoolHighlight.objects.filter(school=school).delete()
            for idx, txt in enumerate(hls):
                SchoolHighlight.objects.create(school=school, text=txt[:300], order=idx)

            SchoolFAQ.objects.filter(school=school).delete()
            for idx, f in enumerate(clean_faqs):
                SchoolFAQ.objects.create(school=school, question=f["q"][:300], answer=f["a"], order=idx)

            return JsonResponse({"ok": True, "message": f'Saved SEO & content for "{school.name}"!', "school": _school_row_json(school)})

        url_key = normalize_listing_url(payload.get("url"))

        if action == "delete":
            registry.pop(url_key, None)
            page.sections = registry
            page.save()
            return JsonResponse({"ok": True, "message": f"Removed override for {url_key}", "registry": {k: v for k, v in registry.items() if k != "__templates__"}})

        if action == "save":
            entry = payload.get("data") or {}
            entry["url"] = url_key
            registry[url_key] = entry
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f"Saved SEO & content for {url_key}!", "registry": {k: v for k, v in registry.items() if k != "__templates__"}})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    templates = _get_templates(registry)
    schools_init = _schools_page_json("", "", 1, 25)
    context = {
        **admin.site.each_context(request),
        "title": "Listing SEO Studio (Default Templates + Per-School SEO & Content)",
        "templates_json": json.dumps(templates),
        "schools_init_json": json.dumps(schools_init),
        "overrides_json": json.dumps({k: v for k, v in registry.items() if k != "__templates__"}),
        "locations_json": json.dumps(_locations_json()),
    }
    return render(request, "admin/schools/listing_seo_studio.html", context)


@api_view(["GET"])
@permission_classes([AllowAny])
def listing_seo_lookup(request):
    """GET /api/listing-seo/?url=/schools?type=Boarding+School&state=Maharashtra"""
    raw_url = request.GET.get("url") or "/schools"
    norm = normalize_listing_url(raw_url)
    page = CMSPage.objects.filter(slug="listing-seo-registry").first()
    registry = page.sections if page and isinstance(page.sections, dict) else {}
    entry = registry.get(norm)
    if not entry and "?" in norm:
        base_path = norm.split("?", 1)[0]
        entry = registry.get(base_path)
    templates = _get_templates(registry)
    return Response({"ok": True, "url": norm, "data": entry or None, "templates": templates})
