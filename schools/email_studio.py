import copy
import json
import re
from django.utils.html import strip_tags

from django.conf import settings
from django.contrib import admin
from django.core.mail import EmailMultiAlternatives
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render

from .models import CMSPage, Owner, ParentProfile, School, SchoolAccount
from .site_studio_admin import get_site_settings

DEFAULT_EMAIL_TEMPLATES = {
    "school_registration": {
        "name": "School Registration",
        "event": "Triggered when a School Owner registers",
        "recipient": "Registered School User",
        "subject": "Welcome to VidyaVista, {name}! Your school registration is received",
        "body": "Hello {name},\n\nThank you for registering {school_name} on VidyaVista.\nOur team is reviewing your profile and will notify you once approved.\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "parent_registration": {
        "name": "Parent Registration",
        "event": "Triggered when a Parent registers",
        "recipient": "Registered Parent",
        "subject": "Welcome to VidyaVista, {name}!",
        "body": "Hello {name},\n\nYour VidyaVista parent account is ready. You can now shortlist schools, compare fees, and track admission enquiries.\n\nWarm regards,\nVidyaVista Team",
        "enabled": True,
    },
    "school_approval": {
        "name": "School Approval",
        "event": "Triggered when Admin approves a School Owner / Profile",
        "recipient": "School",
        "subject": "Approved: {school_name} is now live on VidyaVista!",
        "body": "Congratulations {name},\n\nYour school profile for {school_name} has been approved. Log in to your School Dashboard to manage fees, photos, and incoming enquiries.\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "parent_approval": {
        "name": "Parent Approval",
        "event": "Triggered when Admin approves a Parent account",
        "recipient": "Parent",
        "subject": "Your VidyaVista account is approved",
        "body": "Hello {name},\n\nYour parent account on VidyaVista is approved and active.\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "school_rejection": {
        "name": "School Rejection",
        "event": "Triggered when Admin rejects a School application",
        "recipient": "School",
        "subject": "Update on your VidyaVista school registration",
        "body": "Hello {name},\n\nWe could not approve your registration for {school_name} at this time. Reason: {reason}\n\nPlease reply to this email for assistance.\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "parent_rejection": {
        "name": "Parent Rejection",
        "event": "Triggered when Admin rejects a Parent account",
        "recipient": "Parent",
        "subject": "Update on your VidyaVista account",
        "body": "Hello {name},\n\nYour account request could not be approved. Reason: {reason}\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "plan_purchase": {
        "name": "Plan Purchase",
        "event": "Triggered when a School purchases a membership plan",
        "recipient": "School",
        "subject": "Plan Activated: {plan_name} for {school_name}",
        "body": "Hello {name},\n\nThank you for purchasing the {plan_name} plan (Amount: ₹{amount}) for {school_name}. Your plan benefits are now active in your dashboard.\n\nRegards,\nVidyaVista Billing",
        "enabled": True,
    },
    "enquiry_received": {
        "name": "New Enquiry Notification (To School)",
        "event": "Triggered when a parent submits an enquiry form (Phone & email hidden for privacy)",
        "recipient": "School",
        "subject": "New Admission Enquiry for {school_name} ({class_name})",
        "body": "Hello {school_name} Team,\n\nA new admission enquiry has arrived on VidyaVista for Class: {class_name} (City: {city}).\nPlease log in to your School Dashboard to view the enquiry details.\n(Note: Parent phone and email are kept private.)\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
    "broadcast_promo": {
        "name": "Admission Season Promotion",
        "event": "Broadcast / Promotion template",
        "recipient": "Owners / Parents / Both",
        "subject": "Admissions 2027-28 Open on VidyaVista!",
        "body": "Hello {name},\n\nDiscover top schools, verified fee structures, and admission updates on VidyaVista.\nVisit https://vidyavista.vercel.app today!\n\nRegards,\nVidyaVista Team",
        "enabled": True,
    },
}


def get_email_templates():
    page, _ = CMSPage.objects.get_or_create(
        slug="email-templates-registry",
        defaults={
            "title": "Email Templates Registry",
            "category": "explore",
            "sections": copy.deepcopy(DEFAULT_EMAIL_TEMPLATES),
            "is_published": True,
        },
    )
    raw = page.sections if isinstance(page.sections, dict) else {}
    merged = copy.deepcopy(DEFAULT_EMAIL_TEMPLATES)
    for k, v in raw.items():
        if isinstance(v, dict):
            if k in merged:
                merged[k].update(v)
            else:
                merged[k] = v
    return page, merged


def _render_str(tpl, ctx):
    out = tpl or ""
    for k, v in (ctx or {}).items():
        out = out.replace("{" + str(k) + "}", str(v if v is not None else ""))
    return out


def send_templated_email(template_key, recipient_email, context=None, cc_lead=False):
    """Send an email using the editable template + Site Settings EmailSettings."""
    if not recipient_email:
        return False
    _, templates = get_email_templates()
    tpl = templates.get(template_key)
    if not tpl or tpl.get("enabled") is False:
        return False

    _, site_cfg = get_site_settings()
    es = site_cfg.get("emailSettings") or {}
    from_email = es.get("fromEmail") or getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@vidyavista.in")
    to_list = [recipient_email]
    bcc_list = []
    if cc_lead and es.get("leadEmail"):
        bcc_list.append(es["leadEmail"])

    subj = _render_str(tpl.get("subject", ""), context)
    html_body = _render_str(tpl.get("body", ""), context)
    plain_body = strip_tags(re.sub(r"<br\s*/?>|</p>|</div>|</tr>", "\n", html_body))
    try:
        msg = EmailMultiAlternatives(subject=subj, body=plain_body, from_email=from_email, to=to_list, bcc=bcc_list)
        if "<" in html_body and ">" in html_body:
            msg.attach_alternative(html_body, "text/html")
        msg.send(fail_silently=True)
        return True
    except Exception:
        return False


def email_templates_studio_view(request):
    page, templates = get_email_templates()

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        action = payload.get("action", "save")
        key = (payload.get("key") or "").strip()

        if action == "reset" and key in DEFAULT_EMAIL_TEMPLATES:
            templates[key] = copy.deepcopy(DEFAULT_EMAIL_TEMPLATES[key])
            page.sections = templates
            page.save()
            return JsonResponse({"ok": True, "message": f'Reset "{key}" to default!', "templates": templates})

        if action == "delete" and key and key not in DEFAULT_EMAIL_TEMPLATES:
            templates.pop(key, None)
            page.sections = templates
            page.save()
            return JsonResponse({"ok": True, "message": f'Deleted template "{key}"!', "templates": templates})

        if action == "save" and key:
            templates[key] = payload.get("data") or {}
            page.sections = templates
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Saved template "{key}"!', "templates": templates})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    context = {
        **admin.site.each_context(request),
        "title": "Email Templates Studio",
        "templates_json": json.dumps(templates),
        "default_keys_json": json.dumps(list(DEFAULT_EMAIL_TEMPLATES.keys())),
    }
    return render(request, "admin/schools/email_templates_studio.html", context)


def _broadcast_recipients(audience="both", state="", city=""):
    emails = {}
    if audience in ("owners", "both"):
        qs = SchoolAccount.objects.select_related("user", "school").all()
        if state:
            qs = qs.filter(Q(school__state__iexact=state) | Q(requested_school__state__iexact=state))
        if city:
            qs = qs.filter(Q(school__city__iexact=city) | Q(requested_school__city__iexact=city))
        for sa in qs:
            em = ((sa.user.email if sa.user else "") or "").strip().lower()
            if em:
                emails[em] = {
                    "email": em,
                    "name": getattr(sa, "owner_name", "") or getattr(sa, "contact_name", "") or (sa.user.get_full_name() if sa.user else "") or "School Partner",
                    "school_name": (sa.school.name if sa.school else "") or getattr(sa, "requested_school_name", "") or "Your School",
                    "role": "Owner",
                }
        # Also include Owner emails
        o_qs = Owner.objects.exclude(email="")
        for ow in o_qs:
            em = ow.email.strip().lower()
            if em and em not in emails:
                emails[em] = {"email": em, "name": ow.name or "School Partner", "school_name": "Your School", "role": "Owner"}

    if audience in ("parents", "both"):
        p_qs = ParentProfile.objects.select_related("user").all()
        if state:
            p_qs = p_qs.filter(preferred_city__iexact=city) if city else p_qs
        if city:
            p_qs = p_qs.filter(preferred_city__iexact=city)
        for pp in p_qs:
            em = (pp.email or (pp.user.email if pp.user else "") or "").strip().lower()
            if em and em not in emails:
                emails[em] = {
                    "email": em,
                    "name": getattr(pp, "full_name", "") or getattr(pp, "name", "") or (pp.user.get_full_name() if pp.user else "") or "Parent",
                    "school_name": "",
                    "role": "Parent",
                }
    return list(emails.values())


def broadcast_studio_view(request):
    _, templates = get_email_templates()
    _, site_cfg = get_site_settings()
    es = site_cfg.get("emailSettings") or {}

    if request.method == "GET" and request.GET.get("mode") == "preview_count":
        aud = request.GET.get("audience") or "both"
        st = (request.GET.get("state") or "").strip()
        ct = (request.GET.get("city") or "").strip()
        recips = _broadcast_recipients(aud, st, ct)
        return JsonResponse({"ok": True, "count": len(recips), "sample": recips[:5]})

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        tpl_key = (payload.get("templateKey") or "").strip()
        if not tpl_key or tpl_key not in templates:
            return JsonResponse({"ok": False, "error": "Please select an email template before sending."}, status=400)

        aud = payload.get("audience") or "both"
        st = (payload.get("state") or "").strip()
        ct = (payload.get("city") or "").strip()
        recips = _broadcast_recipients(aud, st, ct)
        if not recips:
            return JsonResponse({"ok": False, "error": "No recipients matched the selected filters."}, status=400)

        tpl = templates[tpl_key]
        from_email = es.get("fromEmail") or getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@vidyavista.in")
        sent = 0
        for r in recips:
            subj = _render_str(tpl.get("subject", ""), r)
            html_body = _render_str(tpl.get("body", ""), r)
            plain_body = strip_tags(re.sub(r"<br\s*/?>|</p>|</div>|</tr>", "\n", html_body))
            try:
                msg = EmailMultiAlternatives(subject=subj, body=plain_body, from_email=from_email, to=[r["email"]])
                if "<" in html_body and ">" in html_body:
                    msg.attach_alternative(html_body, "text/html")
                msg.send(fail_silently=True)
                sent += 1
            except Exception:
                pass
        return JsonResponse({"ok": True, "message": f"Broadcast queued/sent to {sent} of {len(recips)} recipients!", "sent": sent, "total": len(recips)})

    states = list(School.objects.filter(isActive=True).exclude(state="").values_list("state", flat=True).distinct().order_by("state"))
    cities = list(School.objects.filter(isActive=True).exclude(city="").values_list("city", flat=True).distinct().order_by("city"))
    init_recips = _broadcast_recipients("both", "", "")

    context = {
        **admin.site.each_context(request),
        "title": "Broadcast (Promotion Emails Studio)",
        "templates_json": json.dumps(templates),
        "states_json": json.dumps(states),
        "cities_json": json.dumps(cities),
        "init_count": len(init_recips),
        "email_settings_json": json.dumps(es),
    }
    return render(request, "admin/schools/broadcast_studio.html", context)
