import json
from django.contrib import admin, messages
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from .importer import import_colleges_clean_records
from .models import College, CollegeCategorySettings


@require_http_methods(["GET", "POST"])
def import_colleges_json_view(request):
    """Django Admin chunked JSON importer + state cleaner for Engineering & Management colleges."""
    if request.method == "POST":
        # AJAX JSON batch or cleanup request
        content_type = (request.content_type or "").lower()
        if "application/json" in content_type:
            try:
                body = json.loads(request.body.decode("utf-8"))
            except Exception:
                return JsonResponse({"ok": False, "error": "Invalid JSON body"}, status=400)

            action = body.get("action") or "import"
            if action == "delete_state":
                state_name = (body.get("state") or "").strip()
                if not state_name:
                    return JsonResponse({"ok": False, "error": "Select a state to delete"}, status=400)
                deleted, _ = College.objects.filter(state__iexact=state_name).delete()
                return JsonResponse({"ok": True, "deleted": deleted, "state": state_name})

            records = body.get("records") or body.get("data") or []
            section_override = (body.get("section_override") or "").strip().lower()
            mark_featured = bool(body.get("mark_featured"))
            res = import_colleges_clean_records(
                records,
                section_override=section_override,
                mark_featured=mark_featured,
                batch_size=25,
            )
            return JsonResponse({"ok": True, **res})

        # Fallback non-JS multipart upload for smaller files
        up = request.FILES.get("json_file")
        if not up:
            return JsonResponse({"ok": False, "error": "No file uploaded"}, status=400)
        try:
            payload = json.loads(up.read().decode("utf-8"))
            rows = payload if isinstance(payload, list) else (payload.get("colleges") or payload.get("data") or [payload])
            res = import_colleges_clean_records(rows, batch_size=50)
            messages.success(request, f"Imported {res['imported']} / {res['total']} colleges cleanly.")
        except Exception as exc:
            messages.error(request, f"Import failed: {exc}")

    base = College.objects.filter(status="published")
    eng_count = base.filter(sections__icontains="engineering").count()
    mgmt_count = base.filter(sections__icontains="management").count()
    states = sorted(set(College.objects.values_list("state", flat=True)))

    return render(
        request,
        "admin/colleges/import_json.html",
        {
            **admin.site.each_context(request),
            "title": "Import Engineering & Management Colleges JSON",
            "total_colleges": College.objects.count(),
            "eng_count": eng_count,
            "mgmt_count": mgmt_count,
            "states": [s for s in states if s],
        },
    )


@require_http_methods(["GET", "POST"])
def category_manager_view(request):
    """Django Admin Category Manager: Remove Play School & Manage Engineering / Management."""
    cfg = CollegeCategorySettings.get_solo()
    cleanup_summary = None

    if request.method == "POST":
        action = request.POST.get("action") or "save"
        if action == "cleanup_play":
            removed_schools = 0
            cleaned_seo = 0
            try:
                from schools.models import School
                removed_schools = School.objects.filter(
                    Q(type__iexact="Play School") | Q(type__iexact="play") | Q(type__icontains="Play School")
                ).update(is_active=False)
            except Exception:
                pass
            try:
                from schools.listing_seo_admin import save_listing_seo, get_listing_seo
                seo_data = get_listing_seo()
                if isinstance(seo_data, dict):
                    tpls = seo_data.get("templates")
                    if isinstance(tpls, dict) and "play" in tpls:
                        tpls.pop("play", None)
                        save_listing_seo(seo_data)
                        cleaned_seo = 1
            except Exception:
                pass
            cfg.play_school_enabled = False
            cfg.updated_by = getattr(request.user, "username", "") or "admin"
            cfg.save()
            cleanup_summary = f"Archived {removed_schools} legacy Play School listing(s) and cleaned SEO templates."
            messages.success(request, cleanup_summary)
        else:
            cfg.play_school_enabled = request.POST.get("play_school_enabled") == "on"
            cfg.boarding_enabled = request.POST.get("boarding_enabled") == "on"
            cfg.day_enabled = request.POST.get("day_enabled") == "on"
            cfg.engineering_enabled = request.POST.get("engineering_enabled") == "on"
            cfg.management_enabled = request.POST.get("management_enabled") == "on"
            cfg.engineering_title = (request.POST.get("engineering_title") or cfg.engineering_title).strip()[:160]
            cfg.engineering_badge = (request.POST.get("engineering_badge") or cfg.engineering_badge).strip()[:80]
            cfg.engineering_subtitle = (request.POST.get("engineering_subtitle") or cfg.engineering_subtitle).strip()
            cfg.management_title = (request.POST.get("management_title") or cfg.management_title).strip()[:160]
            cfg.management_badge = (request.POST.get("management_badge") or cfg.management_badge).strip()[:80]
            cfg.management_subtitle = (request.POST.get("management_subtitle") or cfg.management_subtitle).strip()
            cfg.updated_by = getattr(request.user, "username", "") or "admin"
            cfg.save()
            messages.success(request, "Category & Higher-Ed Settings saved!")

    play_school_count = 0
    try:
        from schools.models import School
        play_school_count = School.objects.filter(
            Q(type__iexact="Play School") | Q(type__iexact="play") | Q(type__icontains="Play School"),
            is_active=True,
        ).count()
    except Exception:
        pass

    base = College.objects.filter(status="published")
    return render(
        request,
        "admin/colleges/category_manager.html",
        {
            **admin.site.each_context(request),
            "title": "Category Manager (Remove Play School & Configure Engineering/Management)",
            "cfg": cfg,
            "play_school_count": play_school_count,
            "eng_count": base.filter(sections__icontains="engineering").count(),
            "mgmt_count": base.filter(sections__icontains="management").count(),
            "cleanup_summary": cleanup_summary,
        },
    )
