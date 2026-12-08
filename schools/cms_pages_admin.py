import copy
import datetime
import json

from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import render

from .models import CMSPage

INFO_PAGE_META = [
    {"slug": "parents-guide", "label": "Parent's Guide", "url": "/parents-guide", "defaultTag": "Parenting & Education", "isLegal": False},
    {"slug": "admission-guide", "label": "School Admission Guide", "url": "/admission-guide", "defaultTag": "Admission Guide", "isLegal": False},
    {"slug": "admission-process", "label": "Admission Process", "url": "/admission-process", "defaultTag": "Step-by-Step Process", "isLegal": False},
    {"slug": "documents-required", "label": "Documents Required", "url": "/documents-required", "defaultTag": "Checklist", "isLegal": False},
    {"slug": "school-fees-guide", "label": "School Fees Guide", "url": "/school-fees-guide", "defaultTag": "Fee Transparency", "isLegal": False},
    {"slug": "faqs", "label": "FAQs", "url": "/faqs", "defaultTag": "Help & Answers", "isLegal": False},
    {"slug": "about", "label": "About Us", "url": "/about", "defaultTag": "About VidyaVista", "isLegal": False},
    {"slug": "contact", "label": "Contact Us", "url": "/contact", "defaultTag": "Get in Touch", "isLegal": False},
    {"slug": "support", "label": "Help & Support", "url": "/support", "defaultTag": "Support Center", "isLegal": False},
    {"slug": "privacy-policy", "label": "Privacy Policy", "url": "/privacy-policy", "defaultTag": "Legal & DPDP Act 2023", "isLegal": True},
    {"slug": "terms", "label": "Terms & Conditions", "url": "/terms", "defaultTag": "Terms of Use", "isLegal": True},
]

INFO_PAGE_BY_SLUG = {m["slug"]: m for m in INFO_PAGE_META}

LEGAL_DEFAULTS = {
    "privacy-policy": {
        "heading": "Privacy Policy",
        "subtitle": "How VidyaVista collects, uses, stores, and protects your personal data in accordance with India's Digital Personal Data Protection (DPDP) Act, 2023.",
        "intro": "<p><em>Draft Notice: Please have this policy reviewed by legal counsel for full compliance with the Digital Personal Data Protection Act, 2023 (DPDP Act) and applicable Indian IT Rules.</em></p><p>VidyaVista (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) respects the privacy of parents, students, and school representatives using our platform.</p>",
        "sections": [
            {
                "number": "01",
                "title": "1. Information We Collect",
                "body": "<p>We collect personal information you voluntarily provide when searching for schools, requesting free admission counselling, submitting school enquiries, or registering an account — including your name, phone number, email address, preferred city, and child's admission class.</p>",
                "points": ["Contact details (name, phone number, email)", "Admission preferences (city, board, class, budget)", "Technical logs (browser type, IP address, cookies for search preferences)"],
                "image": "",
                "icon": "shield",
                "buttonText": "",
                "buttonLink": "",
            },
            {
                "number": "02",
                "title": "2. How We Use Your Information",
                "body": "<p>Your data is used strictly to connect you with relevant schools, schedule requested admission counselling callbacks, improve search accuracy, and send important admission updates with your consent.</p>",
                "points": ["Providing personalised school shortlists and fee comparisons", "Connecting your enquiry directly with selected schools", "Preventing spam and securing parent/school accounts"],
                "image": "",
                "icon": "check",
                "buttonText": "",
                "buttonLink": "",
            },
            {
                "number": "03",
                "title": "3. Your Rights Under DPDP Act 2023",
                "body": "<p>Under India's DPDP Act 2023, you have the right to access, correct, update, or request erasure of your personal data, and to withdraw consent for counselling communications at any time by writing to our Grievance Officer.</p>",
                "points": [],
                "image": "",
                "icon": "file",
                "buttonText": "",
                "buttonLink": "",
            },
        ],
    },
    "terms": {
        "heading": "Terms & Conditions",
        "subtitle": "Rules, responsibilities, and disclaimers governing your use of the VidyaVista platform.",
        "intro": "<p><em>Draft Notice: Please have these Terms reviewed by legal counsel before final publication.</em></p><p>By accessing or using VidyaVista, you agree to be bound by these Terms &amp; Conditions and our Privacy Policy.</p>",
        "sections": [
            {
                "number": "01",
                "title": "1. Platform Purpose & Indicative Information",
                "body": "<p>VidyaVista is an informational school discovery and comparison platform. School fees, admission dates, seat availability, and facilities shown on the platform are indicative and subject to change by the respective institutions.</p>",
                "points": ["Always confirm final fee structures and admission criteria directly with the school.", "VidyaVista does not guarantee admission to any institution."],
                "image": "",
                "icon": "book",
                "buttonText": "",
                "buttonLink": "",
            },
            {
                "number": "02",
                "title": "2. User & School Owner Responsibilities",
                "body": "<p>Parents and school representatives must provide accurate information when submitting enquiries, reviews, or claiming institutional profiles. Automated scraping, spam enquiries, or misleading claims are strictly prohibited.</p>",
                "points": [],
                "image": "",
                "icon": "users",
                "buttonText": "",
                "buttonLink": "",
            },
            {
                "number": "03",
                "title": "3. Governing Law & Dispute Resolution",
                "body": "<p>These Terms are governed by the laws of India. Any disputes arising from use of the platform shall be subject to the exclusive jurisdiction of competent courts in India.</p>",
                "points": [],
                "image": "",
                "icon": "shield",
                "buttonText": "",
                "buttonLink": "",
            },
        ],
    },
}


def _legacy_sections_to_steps(raw_sections):
    """Migrate legacy CMSPage.sections list into structured studio sections."""
    steps = []
    if not isinstance(raw_sections, list):
        return steps
    for idx, sec in enumerate(raw_sections):
        if not isinstance(sec, dict):
            continue
        pts = sec.get("points") if isinstance(sec.get("points"), list) else []
        body = sec.get("html") or sec.get("body") or ""
        steps.append({
            "number": f"{idx + 1:02d}",
            "title": sec.get("title") or f"Section {idx + 1}",
            "body": body,
            "description": sec.get("body") or "",
            "points": [str(p) for p in pts if str(p).strip()],
            "image": sec.get("image") or "",
            "icon": sec.get("icon") or "",
            "buttonText": sec.get("buttonText") or "",
            "buttonLink": sec.get("buttonLink") or "",
        })
    return steps


def _legacy_faqs_to_items(raw_faqs):
    items = []
    if not isinstance(raw_faqs, list):
        return items
    for f in raw_faqs:
        if isinstance(f, dict):
            q = f.get("question") or f.get("q") or ""
            a = f.get("answer") or f.get("a") or ""
            if q or a:
                items.append({"question": q, "answer": a})
    return items


def build_default_page_config(slug, page=None):
    meta = INFO_PAGE_BY_SLUG.get(slug, {"label": slug, "defaultTag": "Admission Resource", "isLegal": False})
    raw_sec = page.sections if page else None
    has_studio = isinstance(raw_sec, dict) and ("hero" in raw_sec or "steps" in raw_sec or "faq" in raw_sec or "pageSettings" in raw_sec)
    legal_def = LEGAL_DEFAULTS.get(slug, {})

    base_steps = _legacy_sections_to_steps(raw_sec) if isinstance(raw_sec, list) else copy.deepcopy(legal_def.get("sections", []))
    base_faqs = _legacy_faqs_to_items(page.faqs if page else [])

    default_cfg = {
        "pageSettings": {
            "title": (page.title if page and page.title else legal_def.get("heading") or meta["label"]),
            "slug": slug,
            "status": "published" if (page is None or page.is_published) else "draft",
            "showInFooter": slug in ("about", "contact", "support", "privacy-policy", "terms", "parents-guide", "admission-guide", "admission-process", "documents-required", "school-fees-guide", "faqs"),
            "footerColumn": "Legal" if meta.get("isLegal") else ("About VidyaVista" if slug in ("about", "contact", "support") else "Admission Resources"),
        },
        "hero": {
            "visible": True,
            "tag": {"text": meta["defaultTag"], "visible": True},
            "updatedDate": {
                "visible": True,
                "mode": "auto",
                "manualDate": datetime.date.today().isoformat(),
                "label": "Last updated:",
            },
            "effectiveDate": {
                "visible": bool(meta.get("isLegal")),
                "date": datetime.date.today().isoformat(),
                "label": "Effective date:",
            },
            "heading": (page.title if page and page.title else legal_def.get("heading") or meta["label"]),
            "subtitle": (page.subtitle if page and page.subtitle else legal_def.get("subtitle") or ""),
            "intro": (page.content_html if page and page.content_html else legal_def.get("intro") or ""),
            "bgImage": "",
        },
        "buttons": [
            {"text": "Explore All Schools →", "link": "/schools", "visible": not meta.get("isLegal")},
            {"text": "Compare Schools", "link": "/compare", "visible": not meta.get("isLegal")},
        ],
        "steps": base_steps,
        "faq": {
            "heading": "Frequently Asked Questions",
            "source": "own",
            "items": base_faqs,
        },
        "cta": {
            "visible": False,
            "heading": "Need personalized school advice?",
            "description": "Talk to a VidyaVista admission counsellor for free shortlisting.",
            "buttonText": "Get Free Counselling →",
            "buttonLink": "#counselling",
        },
        "grievance": {
            "visible": bool(meta.get("isLegal")),
            "showToc": bool(meta.get("isLegal")),
            "officerName": "Grievance Officer, VidyaVista",
            "email": "hello@vidyavista.in",
            "phone": "+91 91723 93083",
            "address": "VidyaVista Education Services, India",
        },
        "seo": {
            "metaTitle": (page.meta_title if page else "") or "",
            "metaDescription": (page.meta_description if page else "") or "",
            "keywords": "",
            "ogImage": "",
            "canonical": meta.get("url", f"/{slug}"),
        },
        "style": {
            "headingColor": "#0B2A47",
            "subtextColor": "#4E5A68",
            "bgColor": "#FFFFFF",
            "buttonColor": "#0795DC",
            "headingFont": "",
            "bodyFont": "",
            "fontSize": "",
            "fontWeight": "",
        },
    }

    if slug in ("contact", "support"):
        default_cfg["contactExtra"] = {
            "visible": True,
            "supportPhone": "+91 91723 93083",
            "secondaryPhone": "",
            "whatsapp": "9172393083",
            "supportEmail": "hello@vidyavista.in",
            "admissionsEmail": "admissions@vidyavista.in",
            "officeHours": "Mon–Sat, 9:30 AM – 6:30 PM IST",
            "responseTime": "Within 24 hours on business days",
        }

    if has_studio:
        merged = copy.deepcopy(default_cfg)
        for k in ("pageSettings", "hero", "faq", "cta", "grievance", "seo", "style", "contactExtra"):
            if isinstance(raw_sec.get(k), dict):
                merged.setdefault(k, {})
                merged[k].update(raw_sec[k])
        if isinstance(raw_sec.get("hero"), dict):
            for sub in ("tag", "updatedDate", "effectiveDate"):
                if isinstance(raw_sec["hero"].get(sub), dict):
                    merged["hero"][sub] = {**default_cfg["hero"][sub], **raw_sec["hero"][sub]}
        if isinstance(raw_sec.get("buttons"), list):
            merged["buttons"] = raw_sec["buttons"]
        if isinstance(raw_sec.get("steps"), list):
            merged["steps"] = [
                {
                    "number": st.get("number") or f"{i + 1:02d}",
                    "title": st.get("title") or "",
                    "body": st.get("body") if st.get("body") is not None else (st.get("description") or ""),
                    "description": st.get("description") or st.get("body") or "",
                    "points": st.get("points") if isinstance(st.get("points"), list) else [],
                    "image": st.get("image") or "",
                    "icon": st.get("icon") or "",
                    "buttonText": st.get("buttonText") or "",
                    "buttonLink": st.get("buttonLink") or "",
                }
                for i, st in enumerate(raw_sec["steps"])
                if isinstance(st, dict)
            ]
        return merged

    return default_cfg


def _save_page_config(page, cfg):
    ps = cfg.get("pageSettings") or {}
    hero = cfg.get("hero") or {}
    faq = cfg.get("faq") or {}
    seo = cfg.get("seo") or {}

    page.title = hero.get("heading") or ps.get("title") or page.title or ""
    page.subtitle = hero.get("subtitle") or ""
    page.content_html = hero.get("intro") or ""
    page.meta_title = seo.get("metaTitle") or ""
    page.meta_description = seo.get("metaDescription") or ""
    if hasattr(page, "canonical_url"):
        page.canonical_url = seo.get("canonical") or ""

    faq_items = faq.get("items") or []
    page.faqs = [
        {"q": it.get("question", ""), "a": it.get("answer", "")}
        for it in faq_items
        if isinstance(it, dict) and (it.get("question") or it.get("answer"))
    ]

    page.sections = cfg
    page.is_published = (ps.get("status", "published") != "draft")
    page.save()


def cms_pages_studio_view(request):
    slug = (request.GET.get("slug") or "parents-guide").strip()
    if slug not in INFO_PAGE_BY_SLUG:
        slug = "parents-guide"

    # Ensure privacy-policy and terms rows exist in DB on first studio open
    for m in INFO_PAGE_META:
        if m["slug"] in ("privacy-policy", "terms"):
            p, created = CMSPage.objects.get_or_create(
                slug=m["slug"],
                defaults={
                    "title": m["label"],
                    "category": "legal",
                    "is_published": True,
                },
            )
            if created:
                _save_page_config(p, build_default_page_config(m["slug"], None))

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        target_slug = payload.get("slug") or slug
        if target_slug not in INFO_PAGE_BY_SLUG:
            return JsonResponse({"ok": False, "error": "Unknown page slug"}, status=400)

        target_page, _ = CMSPage.objects.get_or_create(
            slug=target_slug,
            defaults={"title": INFO_PAGE_BY_SLUG[target_slug]["label"], "is_published": True},
        )
        cur_cfg = build_default_page_config(target_slug, target_page)
        default_fresh = build_default_page_config(target_slug, None)

        action = payload.get("action", "save_section")
        valid_keys = ("pageSettings", "hero", "buttons", "steps", "faq", "cta", "grievance", "seo", "style", "contactExtra")

        if action == "save_section":
            sec_key = payload.get("sectionKey")
            if sec_key not in valid_keys:
                return JsonResponse({"ok": False, "error": "Unknown section"}, status=400)
            cur_cfg[sec_key] = payload.get("data")
            _save_page_config(target_page, cur_cfg)
            return JsonResponse({"ok": True, "message": f'Saved "{sec_key}" for {target_slug}!', "config": cur_cfg})

        if action == "reset_section":
            sec_key = payload.get("sectionKey")
            if sec_key in default_fresh:
                cur_cfg[sec_key] = copy.deepcopy(default_fresh[sec_key])
                _save_page_config(target_page, cur_cfg)
                return JsonResponse({"ok": True, "message": f'Reset "{sec_key}" to default!', "config": cur_cfg})

        if action == "save_all":
            new_cfg = payload.get("config")
            if isinstance(new_cfg, dict):
                _save_page_config(target_page, new_cfg)
                return JsonResponse({"ok": True, "message": f'All sections saved for {target_slug}!', "config": new_cfg})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    all_pages_cfg = {}
    for m in INFO_PAGE_META:
        p = CMSPage.objects.filter(slug=m["slug"]).first()
        all_pages_cfg[m["slug"]] = build_default_page_config(m["slug"], p)

    hp = CMSPage.objects.filter(slug="homepage").first()
    hp_faqs = _legacy_faqs_to_items(hp.faqs if hp else [])

    context = {
        **admin.site.each_context(request),
        "title": "Edit CMS Info Pages (11 Pages Studio — No Code)",
        "active_slug": slug,
        "pages_meta_json": json.dumps(INFO_PAGE_META),
        "all_configs_json": json.dumps(all_pages_cfg),
        "homepage_faqs_json": json.dumps(hp_faqs),
    }
    return render(request, "admin/schools/cms_pages_studio.html", context)
