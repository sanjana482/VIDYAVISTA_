import json

from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import render

from .listing_seo_admin import _get_registry_page, normalize_listing_url
from .models import LocationPage, School


def _build_hub_quick_urls(existing_keys):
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


def seo_landing_hub_view(request):
    page = _get_registry_page()
    registry = dict(page.sections or {})

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        action = payload.get("action", "save")
        url_key = normalize_listing_url(payload.get("url"))

        if action == "delete":
            registry.pop(url_key, None)
            page.sections = registry
            page.save()
            clean = {k: v for k, v in registry.items() if k != "__templates__"}
            return JsonResponse({"ok": True, "message": f"Deleted SEO landing page for {url_key}", "registry": clean})

        if action == "save":
            entry = payload.get("data") or {}
            entry["url"] = url_key
            registry[url_key] = entry
            page.sections = registry
            page.is_published = True
            page.save()
            clean = {k: v for k, v in registry.items() if k != "__templates__"}
            return JsonResponse({"ok": True, "message": f"Saved SEO Landing Page for {url_key}!", "registry": clean})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    clean_registry = {k: v for k, v in registry.items() if k != "__templates__"}
    quick_urls = _build_hub_quick_urls(clean_registry.keys())
    context = {
        **admin.site.each_context(request),
        "title": "SEO Landing Pages Hub",
        "registry_json": json.dumps(clean_registry),
        "quick_urls_json": json.dumps(quick_urls),
    }
    return render(request, "admin/schools/seo_landing_hub.html", context)
