from django.contrib import admin, messages
from django.shortcuts import redirect, render
from django.utils.text import slugify

from .models import CMSPage

BOARDING_STATES = [
    "Maharashtra", "Karnataka", "Delhi", "Tamil Nadu",
    "Gujarat", "Rajasthan", "Uttar Pradesh", "Madhya Pradesh",
    "Telangana", "West Bengal", "Uttarakhand", "Punjab",
    "Haryana", "Kerala", "Himachal Pradesh", "Goa",
]

POPULAR_CITIES = [
    "Mumbai", "Bengaluru", "Pune", "Dehradun",
    "Hyderabad", "Jaipur", "New Delhi", "Chennai",
    "Kolkata", "Ahmedabad", "Lucknow", "Indore",
    "Nashik", "Thane", "Navi Mumbai", "Nagpur",
    "Noida", "Gurugram", "Chandigarh", "Bhopal",
]

DEFAULT_FAQS = [
    {
        "q": "How do I find the right school for my child?",
        "a": "Choose your preferred city, school type and board. Explore school profiles, compare facilities and fees, and shortlist the schools that suit your child's needs.",
    },
    {
        "q": "What is the difference between a day school and a boarding school?",
        "a": "In a day school, students attend classes and return home after school. In a boarding school, students also live on campus. Day + Boarding options may offer both arrangements.",
    },
    {
        "q": "Which school boards can I compare on VidyaVista?",
        "a": "You can explore schools by boards such as CBSE, ICSE, IB and state boards, depending on the schools listed on the platform.",
    },
    {
        "q": "How can I compare school fees?",
        "a": "Check each school's fee details and compare available information. Fees may vary by class, academic session and additional charges, so confirm the latest fee structure directly with the school.",
    },
    {
        "q": "Can I speak to a school counsellor?",
        "a": "Yes, you can use the counselling request form on VidyaVista. Once the form is connected to the backend, your request can be sent to the counselling team.",
    },
    {
        "q": "Are the school ratings and reviews verified?",
        "a": "Review and rating availability depends on the data displayed on each school profile. Check the review source and date, and confirm important information with the school.",
    },
]


def _pair_list(names, saved_map):
    return [
        {
            "name": name,
            "key": slugify(name),
            "url": saved_map.get(name, ""),
        }
        for name in names
    ]


def homepage_content_view(request):
    page, _ = CMSPage.objects.get_or_create(
        slug="homepage",
        defaults={
            "title": "Find the School",
            "subtitle": "A Brighter Future Begins Here",
            "category": "explore",
            "content_html": "Explore schools, compare facilities and fees, and find a learning environment where your child can learn, grow and shine.",
            "sections": {
                "hero_title_line2": "That Feels Right.",
                "state_images": {},
                "city_images": {},
            },
            "faqs": DEFAULT_FAQS,
            "is_published": True,
        },
    )

    sections = page.sections if isinstance(page.sections, dict) else {}
    state_images = sections.get("state_images") if isinstance(sections.get("state_images"), dict) else {}
    city_images = sections.get("city_images") if isinstance(sections.get("city_images"), dict) else {}

    if request.method == "POST":
        hero_badge = request.POST.get("hero_badge", "").strip()
        hero_title_line1 = request.POST.get("hero_title_line1", "").strip()
        hero_title_line2 = request.POST.get("hero_title_line2", "").strip()
        hero_subtitle = request.POST.get("hero_subtitle", "").strip()
        meta_title = request.POST.get("meta_title", "").strip()
        meta_description = request.POST.get("meta_description", "").strip()
        support_email = request.POST.get("support_email", "").strip()
        support_phone = request.POST.get("support_phone", "").strip()
        support_whatsapp = request.POST.get("support_whatsapp", "").strip()

        new_state_images = {}
        for name in BOARDING_STATES:
            val = request.POST.get(f"state_img_{slugify(name)}", "").strip()
            if val:
                new_state_images[name] = val

        new_city_images = {}
        for name in POPULAR_CITIES:
            val = request.POST.get(f"city_img_{slugify(name)}", "").strip()
            if val:
                new_city_images[name] = val

        faq_qs = request.POST.getlist("faq_q")
        faq_as = request.POST.getlist("faq_a")
        new_faqs = []
        for q, a in zip(faq_qs, faq_as):
            q_clean = q.strip()
            a_clean = a.strip()
            if q_clean and a_clean:
                new_faqs.append({"q": q_clean, "a": a_clean})

        page.subtitle = hero_badge or "A Brighter Future Begins Here"
        page.title = hero_title_line1 or "Find the School"
        page.content_html = hero_subtitle
        page.meta_title = meta_title
        page.meta_description = meta_description
        page.sections = {
            "hero_title_line2": hero_title_line2 or "That Feels Right.",
            "state_images": new_state_images,
            "city_images": new_city_images,
            "support_email": support_email,
            "support_phone": support_phone,
            "support_whatsapp": support_whatsapp,
        }
        page.faqs = new_faqs
        page.is_published = True
        page.save()

        messages.success(request, "Homepage SEO, content, support contact, card images, and FAQs saved successfully!")
        return redirect("vv_homepage_content")

    faqs = page.faqs if isinstance(page.faqs, list) and len(page.faqs) > 0 else DEFAULT_FAQS

    context = {
        **admin.site.each_context(request),
        "title": "Edit Homepage Content",
        "hero_badge": page.subtitle or "A Brighter Future Begins Here",
        "hero_title_line1": page.title or "Find the School",
        "hero_title_line2": sections.get("hero_title_line2") or "That Feels Right.",
        "hero_subtitle": page.content_html or "Explore schools, compare facilities and fees, and find a learning environment where your child can learn, grow and shine.",
        "meta_title": page.meta_title or "VidyaVista | Find the Best Day & Boarding Schools in India",
        "meta_description": page.meta_description or "Search day, boarding and day-cum-boarding schools across India. Compare fees, CBSE / ICSE / IB boards, facilities and parent reviews, then enquire for 2027-28 admission.",
        "support_email": sections.get("support_email") or "hello@vidyavista.in",
        "support_phone": sections.get("support_phone") or "+91 91723 93083",
        "support_whatsapp": sections.get("support_whatsapp") or "9172393083",
        "states": _pair_list(BOARDING_STATES, state_images),
        "cities": _pair_list(POPULAR_CITIES, city_images),
        "faqs": faqs,
    }
    return render(request, "admin/schools/homepage_content.html", context)
