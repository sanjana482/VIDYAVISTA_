import copy
import json
from urllib.parse import parse_qsl, urlencode, urlparse

from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import CMSPage, LocationPage, School

DEFAULT_LISTING_TEMPLATES = {
    "global": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "h1Template": "{type} Schools in {location}",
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
        "extraSections": [],
    },
    "boarding": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "h1Template": "Boarding Schools in {location}",
        "buttonText": "Open the full list →",
        "placeHeading": "Boarding Schools in {location} by city",
        "placeSubtext": "Popular boarding school hubs.",
    },
    "day": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "h1Template": "Day Schools in {location}",
        "buttonText": "Open the full list →",
        "placeHeading": "Day Schools in {location} by area",
        "placeSubtext": "Find campuses near your neighbourhood.",
    },
    "play": {
        "pill": "WHICH SCHOOL FITS YOUR CHILD?",
        "countTemplate": "{count} schools",
        "h1Template": "Play Schools in {location}",
        "buttonText": "Open the full list →",
        "placeHeading": "Play Schools in {location} by area",
        "placeSubtext": "Early learning centres near your home.",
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


def _get_templates(registry):
    raw_t = registry.get("__templates__") if isinstance(registry.get("__templates__"), dict) else {}
    out = copy.deepcopy(DEFAULT_LISTING_TEMPLATES)
    for k in ("global", "boarding", "day", "play"):
        if isinstance(raw_t.get(k), dict):
            out[k].update(raw_t[k])
    return out


def _build_quick_urls(existing_keys):
    urls = [
        "/schools",
        "/boarding-schools",
        "/day-schools",
        "/play-schools",
        "/schools?board=CBSE",
        "/schools?board=ICSE",
        "/schools?board=IB",
        "/schools?board=Cambridge",
    ]
    states = (
        School.objects.filter(isActive=True)
        .exclude(state="")
        .values_list("state", flat=True)
        .distinct()
        .order_by("state")[:25]
    )
    for st in states:
        urls.append(normalize_listing_url(f"/schools?type=Boarding School&state={st}"))

    cities = (
        School.objects.filter(isActive=True)
        .exclude(city="")
        .values_list("city", flat=True)
        .distinct()
        .order_by("city")[:30]
    )
    for ct in cities:
        slug_ct = ct.lower().strip().replace(" ", "-")
        urls.append(f"/schools-in/{slug_ct}")
        urls.append(normalize_listing_url(f"/schools?city={ct}"))

    for lp in LocationPage.objects.all().order_by("name")[:30]:
        if lp.kind == "state":
            urls.append(f"/boarding-schools/{lp.slug}")
        else:
            urls.append(f"/schools-in/{lp.slug}")

    merged = []
    seen = set()
    for u in list(existing_keys) + urls:
        if u == "__templates__":
            continue
        nu = normalize_listing_url(u)
        if nu not in seen:
            seen.add(nu)
            merged.append(nu)
    return merged


def listing_seo_studio_view(request):
    page = _get_registry_page()
    registry = dict(page.sections or {})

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
            registry["__templates__"] = templates
            page.sections = registry
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Saved "{t_key}" listing template!', "templates": templates})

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

    clean_registry = {k: v for k, v in registry.items() if k != "__templates__"}
    templates = _get_templates(registry)
    quick_urls = _build_quick_urls(clean_registry.keys())
    context = {
        **admin.site.each_context(request),
        "title": "Listing & Below-Listing SEO Landing Pages Studio",
        "registry_json": json.dumps(clean_registry),
        "templates_json": json.dumps(templates),
        "quick_urls_json": json.dumps(quick_urls),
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
