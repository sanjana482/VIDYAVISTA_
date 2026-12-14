import copy
import json

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .cms_pages_admin import INFO_PAGE_META, _legacy_faqs_to_items, _save_page_config, build_default_page_config
from .email_studio import DEFAULT_EMAIL_TEMPLATES, _broadcast_recipients, _render_str, get_email_templates, send_vidyavista_email
from .homepage_admin import _get_or_create_homepage, _sync_page_fields
from .homepage_defaults import merge_homepage_config
from .listing_seo_admin import _get_registry_page, _get_templates, _school_row_json, _schools_page_json, normalize_listing_url
from .models import (
    BlogPost,
    CMSPage,
    CounsellorLead,
    Coupon,
    Enquiry,
    Invoice,
    ParentProfile,
    Plan,
    Review,
    School,
    SchoolAccount,
    SchoolFAQ,
    SchoolHighlight,
    SchoolMembership,
)
from .site_studio_admin import DEFAULT_SITE_SETTINGS, get_site_settings

DEFAULT_COLOR_PALETTE = {
    "primary": "#0A5C91",
    "secondary": "#0795DC",
    "accent": "#EC0E58",
    "navbarBg": "#FFFFFF",
    "footerBg": "#0B2A47",
    "buttonBg": "#0795DC",
    "buttonText": "#FFFFFF",
    "pageBg": "#FFFFFF",
}


def record_portal_password(email, raw_pw):
    em = (email or "").strip().lower()
    if not em or not raw_pw:
        return
    page, _ = CMSPage.objects.get_or_create(
        slug="portal-password-vault",
        defaults={"title": "Portal Password Vault", "category": "explore", "sections": {}, "is_published": False},
    )
    vault = dict(page.sections) if isinstance(page.sections, dict) else {}
    vault[em] = raw_pw
    page.sections = vault
    page.save()


def get_portal_password_vault():
    page = CMSPage.objects.filter(slug="portal-password-vault").first()
    return dict(page.sections) if page and isinstance(page.sections, dict) else {}


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_site_settings(request):
    page, cfg = get_site_settings()
    if "colorPalette" not in cfg:
        cfg["colorPalette"] = copy.deepcopy(DEFAULT_COLOR_PALETTE)

    if request.method == "GET":
        return Response({"ok": True, "config": cfg})

    d = request.data or {}
    if isinstance(d.get("config"), dict):
        merged = copy.deepcopy(DEFAULT_SITE_SETTINGS)
        merged["colorPalette"] = copy.deepcopy(DEFAULT_COLOR_PALETTE)
        for k, v in d["config"].items():
            if isinstance(v, dict) and isinstance(merged.get(k), dict):
                merged[k].update(v)
            else:
                merged[k] = v
        page.sections = merged
        page.is_published = True
        page.save()
        return Response({"ok": True, "config": merged})

    sec_key = d.get("sectionKey")
    if sec_key:
        cfg[sec_key] = d.get("data")
        page.sections = cfg
        page.is_published = True
        page.save()
        return Response({"ok": True, "config": cfg})

    return Response({"ok": False, "error": "Invalid payload"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_homepage(request):
    page, _ = _get_or_create_homepage()
    cfg = merge_homepage_config(page.sections, page)
    if request.method == "GET":
        return Response({"ok": True, "config": cfg})

    d = request.data or {}
    if isinstance(d.get("config"), dict):
        cfg = merge_homepage_config(d["config"], None)
        _sync_page_fields(page, cfg)
        return Response({"ok": True, "config": cfg})
    sec_key = d.get("sectionKey")
    if sec_key in cfg:
        cfg[sec_key] = d.get("data")
        _sync_page_fields(page, cfg)
        return Response({"ok": True, "config": cfg})
    return Response({"ok": False, "error": "Invalid homepage payload"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_info_pages(request):
    if request.method == "GET":
        pages = {}
        for m in INFO_PAGE_META:
            p = CMSPage.objects.filter(slug=m["slug"]).first()
            pages[m["slug"]] = build_default_page_config(m["slug"], p)
        return Response({"ok": True, "meta": INFO_PAGE_META, "pages": pages})

    d = request.data or {}
    slug = (d.get("slug") or "").strip()
    if not slug:
        return Response({"ok": False, "error": "Slug required"}, status=400)
    page, _ = CMSPage.objects.get_or_create(slug=slug, defaults={"title": slug, "is_published": True})
    if isinstance(d.get("config"), dict):
        _save_page_config(page, d["config"])
        return Response({"ok": True, "config": d["config"]})
    return Response({"ok": False, "error": "Config required"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_listing_seo(request):
    page = _get_registry_page()
    registry = dict(page.sections or {})

    if request.method == "GET":
        q = (request.GET.get("q") or "").strip()
        stype = (request.GET.get("type") or "").strip()
        try:
            pnum = int(request.GET.get("page") or 1)
        except ValueError:
            pnum = 1
        return Response({
            "ok": True,
            "templates": _get_templates(registry),
            "schools": _schools_page_json(q, stype, pnum, 20),
            "urls": {k: v for k, v in registry.items() if k != "__templates__"},
        })

    d = request.data or {}
    action = d.get("action")
    if action == "save_template":
        t_key = d.get("templateKey") or "global"
        templates = _get_templates(registry)
        templates[t_key] = d.get("data") or {}
        templates["_saved"] = sorted(set(templates.get("_saved", [])) | {t_key})
        registry["__templates__"] = templates
        page.sections = registry
        page.save()
        return Response({"ok": True, "templates": templates})

    if action == "save_school_seo":
        school = School.objects.filter(pk=d.get("id")).first()
        if not school:
            return Response({"ok": False, "error": "School not found"}, status=404)
        data = d.get("data") or {}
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
        clean_faqs = [{"q": (f.get("q") or "").strip(), "a": (f.get("a") or "").strip()} for f in raw_faqs if isinstance(f, dict) and ((f.get("q") or "").strip() or (f.get("a") or "").strip())]
        school.faqs = clean_faqs
        school.save()
        SchoolHighlight.objects.filter(school=school).delete()
        for idx, txt in enumerate(hls):
            SchoolHighlight.objects.create(school=school, text=txt[:300], order=idx)
        SchoolFAQ.objects.filter(school=school).delete()
        for idx, f in enumerate(clean_faqs):
            SchoolFAQ.objects.create(school=school, question=f["q"][:300], answer=f["a"], order=idx)
        return Response({"ok": True, "school": _school_row_json(school)})

    if action == "save_url":
        ukey = normalize_listing_url(d.get("url"))
        entry = d.get("data") or {}
        entry["url"] = ukey
        registry[ukey] = entry
        page.sections = registry
        page.save()
        return Response({"ok": True, "urls": {k: v for k, v in registry.items() if k != "__templates__"}})

    return Response({"ok": False, "error": "Unsupported action"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_plans_coupons(request):
    if request.method == "GET":
        plans = [
            {
                "id": p.id,
                "name": p.name,
                "price": float(p.price),
                "validity_days": p.validity_days,
                "leads_limit": getattr(p, "leads_limit", 100),
                "is_active": p.is_active,
            }
            for p in Plan.objects.all().order_by("price")
        ]
        coupons = [
            {
                "id": c.id,
                "code": c.code,
                "discount_percent": getattr(c, "discount_percent", 10),
                "is_active": c.is_active,
            }
            for c in Coupon.objects.all().order_by("-id")
        ]
        memberships = [
            {
                "id": m.id,
                "school_name": m.school.name if m.school else "—",
                "plan_name": m.plan.name if m.plan else "—",
                "status": m.status,
                "leads_used": getattr(m, "leads_used", 0),
                "leads_limit": getattr(m, "leads_limit", 0),
                "start_date": m.start_date.isoformat() if getattr(m, "start_date", None) else "",
                "end_date": m.end_date.isoformat() if getattr(m, "end_date", None) else "",
            }
            for m in SchoolMembership.objects.select_related("school", "plan").order_by("-id")[:100]
        ]
        invoices = [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "amount": float(getattr(inv, "total_amount", getattr(inv, "amount", 0)) or 0),
                "status": getattr(inv, "status", "paid"),
                "created_at": inv.created_at.isoformat() if getattr(inv, "created_at", None) else "",
            }
            for inv in Invoice.objects.order_by("-id")[:50]
        ]
        return Response({"ok": True, "plans": plans, "coupons": coupons, "memberships": memberships, "invoices": invoices})

    d = request.data or {}
    action = d.get("action")
    if action == "create_plan":
        Plan.objects.create(
            name=(d.get("name") or "New Plan").strip(),
            price=float(d.get("price") or 9999),
            validity_days=int(d.get("validity_days") or 365),
            leads_limit=int(d.get("leads_limit") or 100),
            is_active=True,
        )
        return Response({"ok": True})
    if action == "toggle_plan":
        p = Plan.objects.filter(id=d.get("id")).first()
        if p:
            p.is_active = not p.is_active
            p.save()
        return Response({"ok": True})
    if action == "create_coupon":
        code = (d.get("code") or "").strip().upper()
        if not code:
            return Response({"ok": False, "error": "Coupon code required"}, status=400)
        Coupon.objects.get_or_create(
            code=code,
            defaults={"discount_percent": int(d.get("discount_percent") or 10), "is_active": True},
        )
        return Response({"ok": True})
    if action == "toggle_coupon":
        c = Coupon.objects.filter(id=d.get("id")).first()
        if c:
            c.is_active = not c.is_active
            c.save()
        return Response({"ok": True})
    if action == "delete_coupon":
        Coupon.objects.filter(id=d.get("id")).delete()
        return Response({"ok": True})
    return Response({"ok": False, "error": "Unsupported action"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_users(request):
    vault = get_portal_password_vault()
    if request.method == "GET":
        owners = [
            {
                "id": sa.id,
                "user_id": sa.user_id,
                "name": getattr(sa, "owner_name", "") or (sa.user.get_full_name() if sa.user else "") or "Owner",
                "email": sa.user.email if sa.user else "",
                "mobile": getattr(sa, "mobile", ""),
                "school_name": (sa.school.name if sa.school else "") or getattr(sa, "requested_school_name", ""),
                "status": sa.status,
                "current_password": vault.get((sa.user.email if sa.user else "").strip().lower(), ""),
            }
            for sa in SchoolAccount.objects.select_related("user", "school").order_by("-id")[:200]
        ]
        parents = [
            {
                "id": pp.id,
                "user_id": pp.user_id,
                "name": getattr(pp, "full_name", "") or (pp.user.get_full_name() if pp.user else "") or "Parent",
                "email": pp.email or (pp.user.email if pp.user else ""),
                "mobile": getattr(pp, "mobile", ""),
                "city": getattr(pp, "preferred_city", ""),
                "current_password": vault.get((pp.email or (pp.user.email if pp.user else "")).strip().lower(), ""),
            }
            for pp in ParentProfile.objects.select_related("user").order_by("-id")[:200]
        ]
        counsellor_leads = [
            {
                "id": cl.id,
                "name": getattr(cl, "name", ""),
                "mobile": getattr(cl, "mobile", ""),
                "city": getattr(cl, "city", ""),
                "child_class": getattr(cl, "child_class", ""),
                "source": getattr(cl, "source", ""),
                "created_at": cl.created_at.isoformat() if getattr(cl, "created_at", None) else "",
            }
            for cl in CounsellorLead.objects.order_by("-id")[:100]
        ]
        return Response({"ok": True, "owners": owners, "parents": parents, "counsellorLeads": counsellor_leads})

    d = request.data or {}
    action = d.get("action")
    if action == "reset_password":
        from django.contrib.auth import get_user_model
        User = get_user_model()
        u = User.objects.filter(pk=d.get("user_id")).first()
        pw = (d.get("password") or "").strip()
        if not u or len(pw) < 6:
            return Response({"ok": False, "error": "User and 6+ char password required"}, status=400)
        u.set_password(pw)
        u.save()
        record_portal_password(u.email, pw)
        return Response({"ok": True, "password": pw})

    if action == "owner_status":
        sa = SchoolAccount.objects.filter(id=d.get("id")).first()
        if sa and d.get("status") in ("approved", "rejected", "pending"):
            sa.status = d.get("status")
            sa.save()
        return Response({"ok": True})

    return Response({"ok": False, "error": "Unsupported action"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_email_broadcast(request):
    page, templates = get_email_templates()
    if request.method == "GET":
        states = list(School.objects.filter(isActive=True).exclude(state="").values_list("state", flat=True).distinct().order_by("state"))
        cities = list(School.objects.filter(isActive=True).exclude(city="").values_list("city", flat=True).distinct().order_by("city"))
        return Response({"ok": True, "templates": templates, "states": states, "cities": cities})

    d = request.data or {}
    action = d.get("action")
    if action == "save_templates":
        new_tpls = d.get("templates")
        if isinstance(new_tpls, dict):
            page.sections = new_tpls
            page.save()
            return Response({"ok": True, "templates": new_tpls})
    if action == "send_broadcast":
        tpl_key = (d.get("templateKey") or "").strip()
        if not tpl_key or tpl_key not in templates:
            return Response({"ok": False, "error": "Please select a template"}, status=400)
        recips = _broadcast_recipients(d.get("audience") or "both", d.get("state") or "", d.get("city") or "")
        _, site_cfg = get_site_settings()
        from_email = (site_cfg.get("emailSettings") or {}).get("fromEmail") or "noreply@vidyavista.in"
        tpl = templates[tpl_key]
        def _send_one_sa(recip):
            subj = _render_str(tpl.get("subject", ""), recip)
            body = _render_str(tpl.get("body", ""), recip)
            try:
                ok, err = send_vidyavista_email(to_email=recip["email"], subject=subj, html_body=body, from_email=from_email)
                return ok, err
            except Exception as exc:
                return False, str(exc)

        if len(recips) <= 15:
            from concurrent.futures import ThreadPoolExecutor
            sent = 0
            failed = 0
            last_err = ""
            with ThreadPoolExecutor(max_workers=5) as ex:
                for ok, err in ex.map(_send_one_sa, recips):
                    if ok:
                        sent += 1
                    else:
                        failed += 1
                        if err:
                            last_err = err
            if sent == 0 and failed > 0:
                return Response({"ok": False, "error": last_err or "Email delivery failed", "sent": 0, "total": len(recips)}, status=500)
            return Response({"ok": True, "sent": sent, "failed": failed, "total": len(recips)})
        else:
            import threading
            def _bg_sa(items):
                for item in items:
                    _send_one_sa(item)
            threading.Thread(target=_bg_sa, args=(list(recips),), daemon=True).start()
            return Response({"ok": True, "sent": len(recips), "total": len(recips), "queued": True})
    return Response({"ok": False, "error": "Unsupported action"}, status=400)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def sa_blogs(request):
    if request.method == "GET":
        posts = [
            {
                "id": b.id,
                "title": b.title,
                "slug": b.slug,
                "category": b.category,
                "excerpt": b.excerpt,
                "body": b.body,
                "meta_title": b.meta_title,
                "meta_description": b.meta_description,
                "is_published": b.is_published,
                "published_at": b.published_at.isoformat() if b.published_at else "",
                "views": b.views,
                "manual_views_boost": b.manual_views_boost,
                "total_views": b.total_views,
            }
            for b in BlogPost.objects.order_by("-published_at", "-id")[:100]
        ]
        return Response({"ok": True, "posts": posts})

    d = request.data or {}
    action = d.get("action", "save")
    if action == "delete":
        BlogPost.objects.filter(id=d.get("id")).delete()
        return Response({"ok": True})
    bid = d.get("id")
    b = BlogPost.objects.filter(id=bid).first() if bid else BlogPost()
    b.title = (d.get("title") or "Untitled Post").strip()
    b.category = (d.get("category") or "Choosing a school").strip()
    b.excerpt = (d.get("excerpt") or b.title)[:400]
    b.body = d.get("body") or ""
    b.meta_title = (d.get("meta_title") or "")[:70]
    b.meta_description = (d.get("meta_description") or "")[:170]
    b.is_published = bool(d.get("is_published", True))
    if "manual_views_boost" in d:
        try:
            b.manual_views_boost = max(0, int(d.get("manual_views_boost") or 0))
        except (TypeError, ValueError):
            pass
    b.save()
    return Response({"ok": True, "id": b.id})
