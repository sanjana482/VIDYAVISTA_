import copy
import json
import os
import uuid

from django.conf import settings
from django.contrib import admin
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render
from django.utils.text import get_valid_filename

from .homepage_defaults import DEFAULT_HOMEPAGE_CONFIG, merge_homepage_config
from .models import CMSPage, School


def _get_or_create_homepage():
    return CMSPage.objects.get_or_create(
        slug="homepage",
        defaults={
            "title": DEFAULT_HOMEPAGE_CONFIG["hero"]["titleLine1"],
            "subtitle": DEFAULT_HOMEPAGE_CONFIG["hero"]["badge"],
            "category": "explore",
            "content_html": DEFAULT_HOMEPAGE_CONFIG["hero"]["subtitle"],
            "meta_title": DEFAULT_HOMEPAGE_CONFIG["seo"]["title"],
            "meta_description": DEFAULT_HOMEPAGE_CONFIG["seo"]["description"],
            "sections": copy.deepcopy(DEFAULT_HOMEPAGE_CONFIG),
            "faqs": DEFAULT_HOMEPAGE_CONFIG["faqs"],
            "is_published": True,
        },
    )


def _sync_page_fields(page, cfg):
    """Persist full 23-section config and keep legacy flat fields in sync."""
    hero = cfg.get("hero", {})
    seo = cfg.get("seo", {})
    footer = cfg.get("footer", {})

    page.subtitle = hero.get("badge") or DEFAULT_HOMEPAGE_CONFIG["hero"]["badge"]
    page.title = hero.get("titleLine1") or DEFAULT_HOMEPAGE_CONFIG["hero"]["titleLine1"]
    page.content_html = hero.get("subtitle") or ""
    page.meta_title = seo.get("title") or ""
    page.meta_description = seo.get("description") or ""
    page.faqs = cfg.get("faqs") if isinstance(cfg.get("faqs"), list) else []

    sections = copy.deepcopy(cfg)
    sections["hero_title_line2"] = hero.get("titleLine2") or DEFAULT_HOMEPAGE_CONFIG["hero"]["titleLine2"]
    sections["state_images"] = {
        item["name"]: item["image"]
        for item in cfg.get("topStates", {}).get("items", [])
        if item.get("name") and item.get("image")
    }
    sections["city_images"] = {
        item["name"]: item["image"]
        for item in cfg.get("popularCities", {}).get("items", [])
        if item.get("name") and item.get("image")
    }
    sections["support_email"] = footer.get("email") or ""
    sections["support_phone"] = footer.get("phone") or ""
    sections["support_whatsapp"] = footer.get("whatsapp") or ""

    page.sections = sections
    page.is_published = True
    page.save()


def _resolve_school_map(cfg):
    ids = set()
    for key in ("featuredSchools", "recommendedSchools"):
        for sid in cfg.get(key, {}).get("schoolIds", []) or []:
            try:
                ids.add(int(sid))
            except (TypeError, ValueError):
                pass
    if not ids:
        return {}
    rows = School.objects.filter(Q(school_id__in=ids) | Q(id__in=ids)).values(
        "id", "school_id", "name", "city", "state", "type", "slug"
    )
    out = {}
    for r in rows:
        sid = r["school_id"] or r["id"]
        out[str(sid)] = {
            "id": sid,
            "name": r["name"],
            "city": r["city"],
            "state": r["state"],
            "type": "Day School" if r["type"] == "Day" else r["type"],
            "slug": r["slug"],
        }
    return out


def homepage_schools_search(request):
    """GET /admin/homepage-schools-search/?category=...&q=..."""
    cat = (request.GET.get("category") or "").strip()
    q = (request.GET.get("q") or "").strip()
    qs = School.objects.filter(isActive=True)

    if cat:
        c_low = cat.lower()
        if "boarding" in c_low:
            qs = qs.filter(type="Boarding School")
        elif "play" in c_low:
            qs = qs.filter(type="Play School")
        elif "day" in c_low:
            qs = qs.filter(type__in=["Day", "Day School"])

    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(area__icontains=q))

    rows = qs.order_by("-isFeatured", "-rating", "name").values(
        "id", "school_id", "name", "city", "state", "type", "slug"
    )[:25]

    data = [
        {
            "id": r["school_id"] or r["id"],
            "name": r["name"],
            "city": r["city"],
            "state": r["state"],
            "type": "Day School" if r["type"] == "Day" else r["type"],
            "slug": r["slug"],
        }
        for r in rows
    ]
    return JsonResponse({"ok": True, "schools": data})


def admin_upload_image(request):
    """POST /admin/upload-image/ — saves an image via default_storage and returns its URL."""
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    f = request.FILES.get("file") or request.FILES.get("image")
    if not f:
        return JsonResponse({"ok": False, "error": "No image file provided"}, status=400)
    ext = os.path.splitext(f.name or "")[1].lower()
    if ext not in (".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"):
        return JsonResponse({"ok": False, "error": "Unsupported image type"}, status=400)
    safe = get_valid_filename(os.path.splitext(f.name or "image")[0])[:40] or "img"
    rel_path = f"cms_uploads/{uuid.uuid4().hex[:10]}_{safe}{ext}"
    try:
        saved_path = default_storage.save(rel_path, ContentFile(f.read()))
        url = default_storage.url(saved_path)
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)
    if url.startswith("/"):
        url = request.build_absolute_uri(url)
    return JsonResponse({"ok": True, "url": url})


def homepage_content_view(request):
    page, _ = _get_or_create_homepage()
    cfg = merge_homepage_config(page.sections, page)

    if request.method == "POST":
        if request.content_type and "application/json" in request.content_type:
            try:
                payload = json.loads(request.body.decode("utf-8"))
            except Exception:
                return JsonResponse({"ok": False, "error": "Invalid JSON payload"}, status=400)

            action = payload.get("action", "save_section")
            if action == "reset_section":
                key = payload.get("sectionKey")
                if key not in DEFAULT_HOMEPAGE_CONFIG:
                    return JsonResponse({"ok": False, "error": "Unknown section"}, status=400)
                cfg[key] = copy.deepcopy(DEFAULT_HOMEPAGE_CONFIG[key])
                _sync_page_fields(page, cfg)
                return JsonResponse({
                    "ok": True,
                    "message": f'"{key}" reset to default!',
                    "config": cfg,
                    "schoolMap": _resolve_school_map(cfg),
                })

            if action == "save_section":
                key = payload.get("sectionKey")
                if key not in DEFAULT_HOMEPAGE_CONFIG:
                    return JsonResponse({"ok": False, "error": "Unknown section"}, status=400)
                cfg[key] = payload.get("data")
                _sync_page_fields(page, cfg)
                return JsonResponse({
                    "ok": True,
                    "message": f'Section "{key}" saved and live!',
                    "config": cfg,
                    "schoolMap": _resolve_school_map(cfg),
                })

            if action == "save_all":
                new_cfg = payload.get("config")
                if isinstance(new_cfg, dict):
                    cfg = merge_homepage_config(new_cfg, None)
                    _sync_page_fields(page, cfg)
                    return JsonResponse({
                        "ok": True,
                        "message": "All homepage sections saved and live!",
                        "config": cfg,
                        "schoolMap": _resolve_school_map(cfg),
                    })

        return JsonResponse({"ok": False, "error": "Unsupported request"}, status=400)

    schools_count = School.objects.filter(isActive=True).count()
    states_count = (
        School.objects.filter(isActive=True)
        .exclude(state="")
        .values("state")
        .distinct()
        .count()
    )

    context = {
        **admin.site.each_context(request),
        "title": "Edit Homepage Content (23 Sections Studio)",
        "config_json": json.dumps(cfg),
        "defaults_json": json.dumps(DEFAULT_HOMEPAGE_CONFIG),
        "school_map_json": json.dumps(_resolve_school_map(cfg)),
        "db_stats_json": json.dumps({"schools": schools_count, "states": states_count}),
    }
    return render(request, "admin/schools/homepage_content.html", context)
