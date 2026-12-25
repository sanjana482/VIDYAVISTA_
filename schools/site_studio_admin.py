import copy
import json

from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import render

from .models import CMSPage

DEFAULT_SITE_SETTINGS = {
    "siteIdentity": {
        "siteName": "VidyaVista",
        "domainName": "VidyaVista",
        "siteUrl": "https://vidyavista-delta.vercel.app",
        "favicon": "",
        "faviconVersion": "1",
        "appleIcon": "",
        "pwaIcon": "",
        "logoLight": "/logo.png",
        "logoDark": "/logo.png",
        "footerLogo": "/logo.png",
        "ogImage": "/logo.png",
        "themeColor": "#0A5C91",
    },
    "basicSettings": {
        "domainName": "VidyaVista",
        "gstPercent": 18,
        "boardingPhone": "+91 88289 12891",
        "dayPhone": "+91 88289 12891",
        "playPhone": "+91 88289 12891",
        "engineeringPhone": "+91 88289 12891",
        "managementPhone": "+91 88289 12891",
        "listingCallNumber": "+91 88289 12891",
        "listingWhatsappNumber": "918828912891",
    },
    "emailSettings": {
        "toEmail": "vidyavistaofficial@gmail.com",
        "fromEmail": "noreply@vidyavista.in",
        "leadEmail": "vidyavistaofficial@gmail.com",
        "logoUrl": "",
    },
    "socialMedia": {
        "facebook": "",
        "instagram": "",
        "youtube": "",
        "linkedin": "",
        "x": "",
    },
    "uiLabels": [
        {"key": "back_to_top", "text": "Back to top ↑"},
        {"key": "open_full_list", "text": "Open the full list"},
        {"key": "jump_to", "text": "Jump to"},
        {"key": "view_schools", "text": "View schools"},
        {"key": "read_more", "text": "Read more ↓"},
        {"key": "show_less", "text": "Show less ↑"},
        {"key": "search_placeholder", "text": "Search schools by name, city or area..."},
        {"key": "no_results", "text": "No schools matched your filters. Try clearing one filter."},
    ],
    "counsellingModal": {
        "badge": "100% Free School Counselling",
        "title": "Talk to an Admission Counsellor",
        "subtitle": "Share a few quick details to get free guidance on schools, fees, admission dates & campus visits.",
        "headerColor1": "#091E33",
        "headerColor2": "#0795DC",
        "buttonText": "Request Free Callback →",
        "buttonColor": "#0A5C91",
        "privacyNote": "100% Privacy Guarantee · We never spam.",
        "privacyLink": "/privacy-policy",
        "successTitle": "Callback Requested!",
        "successMessage": "Thank you! Our expert school counsellor will call you shortly.",
        "mobileError": "Please enter a valid 10-digit Indian mobile number (starts with 6-9).",
        "notifyEmail": "",
        "notifyWhatsapp": "",
        "enableHoneypot": True,
        "cityChips": ["Indore", "Bhopal", "Delhi NCR", "Mumbai", "Pune", "Bengaluru", "Hyderabad", "Jaipur"],
        "fields": [
            {"key": "name", "label": "Your Name *", "placeholder": "e.g. Rajesh Kumar", "helperText": "", "required": True, "visible": True, "options": []},
            {"key": "mobile", "label": "10-digit mobile number *", "placeholder": "9876543210", "helperText": "Our counsellor will call you on this number", "required": True, "visible": True, "options": []},
            {"key": "childClass", "label": "Admission for class", "placeholder": "", "required": False, "visible": True, "options": ["Toddler / Pre-Nursery", "Nursery", "LKG", "UKG", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"]},
            {"key": "board", "label": "Preferred board", "placeholder": "", "required": False, "visible": True, "options": ["Any / Not Sure", "CBSE", "ICSE", "IB", "State Board", "Cambridge"]},
            {"key": "city", "label": "City / Location preferred", "placeholder": "e.g. Pune, Bengaluru, Dehradun", "helperText": "", "required": False, "visible": True, "options": []},
            {"key": "notes", "label": "Any specific requirement? (optional)", "placeholder": "Budget, hostel preference, sports, etc.", "helperText": "", "required": False, "visible": True, "options": []},
        ],
    },
    "badges": {
        "featuredText": "Featured",
        "featuredBg": "#EC0E58",
        "featuredColor": "#FFFFFF",
        "openText": "Admission Now",
        "openBg": "#E4F7EC",
        "openColor": "#0F7A3D",
        "soonText": "Beginning Soon",
        "soonBg": "#E1F1FA",
        "soonColor": "#0A5C91",
        "closingText": "Closing Soon",
        "closingBg": "#FFF3DC",
        "closingColor": "#B26A00",
        "closedText": "Admissions Closed",
        "closedBg": "#FDE8EF",
        "closedColor": "#C8104F",
    },
    "profile": {
        "maskContacts": True,
        "maskLabel": "Masked for privacy — Enquire or click to reveal",
        "aboutHeadingPrefix": "About",
        "goodToKnowLabel": "Good to know:",
        "sourceLabel": "Source:",
        "facilitiesHeading": "Facilities",
        "facilitiesSubtitle": "Campus infrastructure, sports and academic amenities",
        "admissionHeading": "Admission process 2027-28",
        "contactHeading": "Contact & location",
        "photosHeading": "School photos",
        "faqsHeadingPrefix": "FAQs about",
        "similarHeading": "Similar schools you may like",
        "showReviews": True,
        "reviewsHeading": "Parent reviews & ratings",
    },
    "auth": {
        "parentLoginTitle": "Parent & Student Sign In",
        "parentLoginSubtitle": "Sign in to view shortlisted schools, enquiries and counselling updates.",
        "parentRegisterTitle": "Create Parent Account",
        "parentRegisterSubtitle": "Save schools, compare fees and get free admission guidance.",
        "schoolLoginTitle": "School Owner Sign In",
        "schoolLoginSubtitle": "Manage your school profile, photos, fees and parent enquiries.",
        "schoolRegisterTitle": "Register Your School",
        "schoolRegisterSubtitle": "Claim or list your school on VidyaVista to reach parents across India.",
        "captchaLabel": "Security Verification (Enter code shown in image)",
        "loginButton": "Sign In",
        "registerButton": "Create Account",
    },
    "colorPalette": {
        "primary": "#0A5C91",
        "secondary": "#0795DC",
        "accent": "#EC0E58",
        "navbarBg": "#FFFFFF",
        "footerBg": "#0B2A47",
        "buttonBg": "#0795DC",
        "buttonText": "#FFFFFF",
        "pageBg": "#FFFFFF",
    },
}


def get_site_settings():
    page, _ = CMSPage.objects.get_or_create(
        slug="site-settings",
        defaults={
            "title": "Global Site Settings",
            "category": "explore",
            "sections": copy.deepcopy(DEFAULT_SITE_SETTINGS),
            "is_published": True,
        },
    )
    raw = page.sections if isinstance(page.sections, dict) else {}
    merged = copy.deepcopy(DEFAULT_SITE_SETTINGS)
    for k in ("siteIdentity", "basicSettings", "emailSettings", "socialMedia", "counsellingModal", "badges", "profile", "auth", "colorPalette"):
        if isinstance(raw.get(k), dict):
            merged[k].update(raw[k])
    if isinstance(raw.get("uiLabels"), list):
        merged["uiLabels"] = raw["uiLabels"]
    return page, merged


def site_studio_view(request):
    page, cfg = get_site_settings()

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        action = payload.get("action", "save_section")
        if action == "save_section":
            key = payload.get("sectionKey")
            if key not in DEFAULT_SITE_SETTINGS:
                return JsonResponse({"ok": False, "error": "Unknown section"}, status=400)
            cfg[key] = payload.get("data")
            page.sections = cfg
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Saved "{key}"!', "config": cfg})

        if action == "reset_section":
            key = payload.get("sectionKey")
            if key not in DEFAULT_SITE_SETTINGS:
                return JsonResponse({"ok": False, "error": "Unknown section"}, status=400)
            cfg[key] = copy.deepcopy(DEFAULT_SITE_SETTINGS[key])
            page.sections = cfg
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Reset "{key}" to default!', "config": cfg})

        if action == "save_all":
            new_cfg = payload.get("config")
            if isinstance(new_cfg, dict):
                merged = copy.deepcopy(DEFAULT_SITE_SETTINGS)
                for k in ("siteIdentity", "basicSettings", "emailSettings", "socialMedia", "counsellingModal", "badges", "profile", "auth", "colorPalette"):
                    if isinstance(new_cfg.get(k), dict):
                        merged[k].update(new_cfg[k])
                if isinstance(new_cfg.get("uiLabels"), list):
                    merged["uiLabels"] = new_cfg["uiLabels"]
                page.sections = merged
                page.is_published = True
                page.save()
                return JsonResponse({"ok": True, "message": "All Site & Global Settings saved!", "config": merged})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    context = {
        **admin.site.each_context(request),
        "title": "Site & Global Settings Studio (Favicon, UI Labels, Counselling Form, Badges, Profile & Auth)",
        "config_json": json.dumps(cfg),
        "defaults_json": json.dumps(DEFAULT_SITE_SETTINGS),
        "initial_tab": (request.GET.get("tab") or "siteIdentity").strip(),
    }
    return render(request, "admin/schools/site_studio.html", context)


def view_count_settings_view(request):
    from django.utils import timezone

    page, _ = CMSPage.objects.get_or_create(
        slug="view-count-settings",
        defaults={
            "title": "View Count Settings",
            "category": "explore",
            "sections": {"ip_daily_limit": 5, "updated_by": "", "updated_at": ""},
            "is_published": True,
        },
    )
    data = dict(page.sections) if isinstance(page.sections, dict) else {"ip_daily_limit": 5}
    saved = False
    error = ""

    if request.method == "POST":
        raw = (request.POST.get("ip_daily_limit") or "").strip()
        try:
            val = int(raw)
            if val < 1 or val > 1000:
                raise ValueError("Out of range")
            data["ip_daily_limit"] = val
            data["updated_by"] = getattr(request.user, "email", "") or getattr(request.user, "username", "admin")
            data["updated_at"] = timezone.now().strftime("%Y-%m-%d %H:%M UTC")
            page.sections = data
            page.is_published = True
            page.save()
            saved = True
        except Exception:
            error = "Please enter a whole number between 1 and 1000."

    context = {
        **admin.site.each_context(request),
        "title": "View Count Settings",
        "ip_daily_limit": int(data.get("ip_daily_limit") or 5),
        "updated_at": data.get("updated_at") or "",
        "updated_by": data.get("updated_by") or "",
        "saved": saved,
        "error": error,
    }
    return render(request, "admin/schools/view_count_settings.html", context)
