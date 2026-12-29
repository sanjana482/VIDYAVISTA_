"""Complete 23-section Homepage Configuration Schema & Defaults for VidyaVista."""
import copy
from .editorial_defaults import DEFAULT_HOME_EDITORIAL

DEFAULT_STYLE = {
    "headingColor": "",
    "subtextColor": "",
    "bgColor": "",
    "buttonColor": "",
    "buttonTextColor": "",
    "badgeColor": "",
    "headingFont": "",
    "bodyFont": "",
    "fontSize": "",
    "fontWeight": "",
}

DEFAULT_HOMEPAGE_CONFIG = {
    "navbar": {
        "visible": True,
        "logo": "/logo.png",
        "ctaText": "Free Counselling",
        "loginText": "Login",
        "signupText": "Sign Up",
        "items": [
            {"label": "Home", "link": "/", "visible": True},
            {"label": "Schools", "link": "/schools", "visible": True},
            {"label": "Engineering", "link": "/schools?type=Engineering", "visible": True},
            {"label": "Management", "link": "/schools?type=Management", "visible": True},
            {"label": "Compare", "link": "/compare", "visible": True},
            {"label": "Blog", "link": "/blog", "visible": True},
            {"label": "For Schools", "link": "/login?role=school", "visible": True},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "bgColor": "#FFFFFF", "buttonColor": "#0795DC", "buttonTextColor": "#FFFFFF"},
    },
    "hero": {
        "visible": True,
        "showAirplane": True,
        "bgAnimation": "auto",
        "bgMediaType": "none",
        "bgMediaUrl": "",
        "bgMediaOpacity": 100,
        "badge": "A Brighter Future Begins Here",
        "titleLine1": "Find the School",
        "titleLine2": "That Feels Right.",
        "subtitle": "Explore schools, compare facilities and fees, and find a learning environment where your child can learn, grow and shine.",
        "style": {**DEFAULT_STYLE, "headingColor": "#0F2742", "subtextColor": "#5B6B80", "badgeColor": "#0A69A8"},
    },
    "heroStats": {
        "visible": True,
        "items": [
            {"label": "Schools listed", "value": "4,600", "auto": True},
            {"label": "States covered", "value": "28", "auto": True},
            {"label": "Happy parents", "value": "50,000", "auto": False},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#0F2742", "subtextColor": "#64748B"},
    },
    "searchCard": {
        "visible": True,
        "title": "Find your ideal school",
        "subtitle": "Select a school type to get started",
        "tabs": [
            {"type": "Boarding Schools", "shortLabel": "Boarding", "icon": "school"},
            {"type": "Day Schools", "shortLabel": "Day Schools", "icon": "sun"},
            {"type": "Engineering Colleges", "shortLabel": "Engineering", "icon": "atom"},
            {"type": "Management Colleges", "shortLabel": "Management", "icon": "bulb"},
        ],
        "statePlaceholder": "Choose your state",
        "cityPlaceholder": "Choose your city",
        "directSearchLabel": "Direct school search",
        "searchPlaceholder": "Rishi Valley School",
        "style": {**DEFAULT_STYLE, "headingColor": "#0F2742", "bgColor": "#FFFFFF", "buttonColor": "#0795DC", "buttonTextColor": "#FFFFFF"},
    },
    "ticker": {
        "visible": True,
        "items": [
            {"icon": "book", "label": "CBSE"},
            {"icon": "cap", "label": "ICSE"},
            {"icon": "school", "label": "IB"},
            {"icon": "globe", "label": "Cambridge"},
            {"icon": "school", "label": "Boarding"},
            {"icon": "sun", "label": "Day Schools"},
            {"icon": "atom", "label": "Engineering"},
            {"icon": "bulb", "label": "Management"},
            {"icon": "bulb", "label": "Smart Classes"},
            {"icon": "pencil", "label": "Art & Music"},
            {"icon": "atom", "label": "Science Labs"},
            {"icon": "star", "label": "Sports"},
            {"icon": "pin", "label": "28 States", "autoStates": True},
        ],
        "style": {**DEFAULT_STYLE},
    },
    "featuredTicker": {
        "visible": True,
        "title": "Featured Schools",
        "hint": "Hover to pause \u00b7 Click any school to preview",
        "displayStyle": "bar",
        "speed": "normal",
        "source": "featured",
        "pauseOnHover": True,
        "edgeFade": True,
        "maxSchools": 12,
        "style": {**DEFAULT_STYLE},
    },
    "findYourFit": {
        "visible": True,
        "badge": "Find your fit",
        "heading": "Explore Schools Your Way",
        "subtext": "Pick a school format to discover verified campuses, fee structures, and admission timelines.",
        "cards": [
            {"title": "Boarding Schools", "description": "Discover schools with residential facilities.", "link": "/boarding-schools", "image": "", "icon": "school"},
            {"title": "Day Schools", "description": "Explore schools for everyday learning and growth.", "link": "/schools?type=Day+School", "image": "", "icon": "sun"},
            {"title": "Engineering Colleges", "description": "Compare top B.Tech & M.Tech campuses by cutoffs, fees and placements.", "link": "/schools?type=Engineering", "image": "", "icon": "atom"},
            {"title": "Management Colleges", "description": "Explore MBA & PGDM institutions with ROI, CAT/MAT cutoffs and recruiters.", "link": "/schools?type=Management", "image": "", "icon": "bulb"},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#5C6A7B", "bgColor": "#FAFCFD"},
    },
    "cityPicker": {
        "visible": True,
        "badge": "Which school fits your child?",
        "heading": "Which city are you looking in?",
        "description": "Day schools are shown city by city, so you only see schools your child can actually reach.",
        "buttonText": "Open the full list",
        "maxCities": 18,
        "selectedCities": [],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#4A5C70", "bgColor": "#FFFFFF", "buttonColor": "#0A5C91", "buttonTextColor": "#FFFFFF"},
    },
    "featuredSchools": {
        "visible": True,
        "eyebrow": "Handpicked for you",
        "heading": "Featured Schools",
        "subtext": "Discover schools highlighted by our verified partners.",
        "badge": "✦ Featured partner schools",
        "buttonText": "Explore All Schools",
        "schoolIds": [],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#5C6A7B", "badgeColor": "#C8104F", "buttonColor": "#0A5C91", "buttonTextColor": "#FFFFFF"},
    },
    "parentDesk": {
        "visible": True,
        "badge": "Parent desk",
        "heading": "Three checks before you fill a form.",
        "buttonText": "Browse schools",
        "buttonLink": "/schools",
        "cards": [
            {"icon": "scale", "title": "Side-by-side fees", "description": "Open the listing and shortlist schools to compare.", "link": "/schools"},
            {"icon": "book", "title": "Pick a board", "description": "CBSE, ICSE, IB, Cambridge or state board.", "link": "#boards"},
            {"icon": "mapPin", "title": "Start from a city", "description": "Day schools near home, boarding by state.", "link": "#places"},
        ],
        "checklistHeading": "What to confirm on a shortlist",
        "checklistSubtext": "The same four questions, for every school you keep. Schools publish their own dates and fee sheets.",
        "checklist": [
            "Fees for the class you want, plus transport and annual charges",
            "Board, class range, and whether day or boarding is offered",
            "How far the campus is from home, and the visit day",
            "What recent parents wrote about teachers and safety",
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#172433", "subtextColor": "#66707C", "bgColor": "#FFFFFF"},
    },
    "highestRated": {
        "visible": True,
        "badge": "Parent rated",
        "heading": "Highest Rated Schools",
        "subtext": "Top schools rated by parents on academics, safety, and campus life.",
        "buttonText": "Explore All Rated Schools",
        "limit": 10,
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#5C6A7B"},
    },
    "topStates": {
        "visible": True,
        "badge": "Explore by state",
        "heading": "Top States for Boarding Schools",
        "subtext": "Explore boarding schools in popular education destinations across India.",
        "buttonText": "View schools",
        "items": [
            {"name": "Maharashtra", "image": "", "slug": "maharashtra"},
            {"name": "Karnataka", "image": "", "slug": "karnataka"},
            {"name": "Delhi", "image": "", "slug": "delhi"},
            {"name": "Tamil Nadu", "image": "", "slug": "tamil-nadu"},
            {"name": "Gujarat", "image": "", "slug": "gujarat"},
            {"name": "Rajasthan", "image": "", "slug": "rajasthan"},
            {"name": "Uttar Pradesh", "image": "", "slug": "uttar-pradesh"},
            {"name": "Madhya Pradesh", "image": "", "slug": "madhya-pradesh"},
            {"name": "Telangana", "image": "", "slug": "telangana"},
            {"name": "West Bengal", "image": "", "slug": "west-bengal"},
            {"name": "Uttarakhand", "image": "", "slug": "uttarakhand"},
            {"name": "Punjab", "image": "", "slug": "punjab"},
            {"name": "Haryana", "image": "", "slug": "haryana"},
            {"name": "Kerala", "image": "", "slug": "kerala"},
            {"name": "Himachal Pradesh", "image": "", "slug": "himachal-pradesh"},
            {"name": "Goa", "image": "", "slug": "goa"},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#12304A", "subtextColor": "#5C6A7B"},
    },
    "popularCities": {
        "visible": True,
        "badge": "Explore by city",
        "heading": "Popular Cities for Day Schools",
        "subtext": "Discover day schools across India's leading education destinations.",
        "buttonText": "View schools",
        "items": [
            {"name": "Mumbai", "image": "", "slug": "mumbai"},
            {"name": "Bengaluru", "image": "", "slug": "bengaluru"},
            {"name": "Pune", "image": "", "slug": "pune"},
            {"name": "Dehradun", "image": "", "slug": "dehradun"},
            {"name": "Hyderabad", "image": "", "slug": "hyderabad"},
            {"name": "Jaipur", "image": "", "slug": "jaipur"},
            {"name": "New Delhi", "image": "", "slug": "new-delhi"},
            {"name": "Chennai", "image": "", "slug": "chennai"},
            {"name": "Kolkata", "image": "", "slug": "kolkata"},
            {"name": "Ahmedabad", "image": "", "slug": "ahmedabad"},
            {"name": "Lucknow", "image": "", "slug": "lucknow"},
            {"name": "Indore", "image": "", "slug": "indore"},
            {"name": "Nashik", "image": "", "slug": "nashik"},
            {"name": "Thane", "image": "", "slug": "thane"},
            {"name": "Navi Mumbai", "image": "", "slug": "navi-mumbai"},
            {"name": "Nagpur", "image": "", "slug": "nagpur"},
            {"name": "Noida", "image": "", "slug": "noida"},
            {"name": "Gurugram", "image": "", "slug": "gurugram"},
            {"name": "Chandigarh", "image": "", "slug": "chandigarh"},
            {"name": "Bhopal", "image": "", "slug": "bhopal"},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#12304A", "subtextColor": "#5C6A7B"},
    },
    "howFamiliesDecide": {
        "visible": True,
        "badge": "How families decide",
        "title": "The same four questions, every city.",
        "steps": [
            {"number": "01", "title": "Annual fee band", "description": "Parents usually start with a ceiling, then drop schools that sit above it."},
            {"number": "02", "title": "Board fit", "description": "CBSE for transfers, ICSE for depth, IB when the family may move countries."},
            {"number": "03", "title": "Commute or campus", "description": "Day schools are filtered by locality. Boarding searches start from the state."},
            {"number": "04", "title": "Admission date", "description": "A strong school with a closed window is less useful than an open one this month."},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#FFFFFF", "subtextColor": "#B8C2CE", "bgColor": "#172433", "badgeColor": "#F3C7B2"},
    },
    "boards": {
        "visible": True,
        "badge": "Curriculum options",
        "heading": "Find schools by board",
        "subtext": "Filter schools by the curriculum that fits your child best.",
        "items": [
            {"name": "CBSE", "fullForm": "Central Board of Secondary Education", "icon": "graduation", "link": "/schools?board=CBSE", "visible": True},
            {"name": "ICSE", "fullForm": "Council for Indian School Certificate", "icon": "book", "link": "/schools?board=ICSE", "visible": True},
            {"name": "IB", "fullForm": "International Baccalaureate", "icon": "globe", "link": "/schools?board=IB", "visible": True},
            {"name": "Cambridge", "fullForm": "Cambridge Assessment International", "icon": "trophy", "link": "/schools?board=Cambridge", "visible": True},
            {"name": "State Board", "fullForm": "State Government Syllabus", "icon": "school", "link": "/schools?board=State+Board", "visible": True},
            {"name": "NIOS", "fullForm": "National Institute of Open Schooling", "icon": "file", "link": "/schools?board=NIOS", "visible": True},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#5C6A7B"},
    },
    "admissionJourney": {
        "visible": True,
        "badge": "Your admission journey",
        "title": "A simpler path to the right school",
        "subtitle": "Thoughtful choices, one step at a time.",
        "steps": [
            {"number": "01", "title": "Discover your options", "description": "Start with your city, preferred board and what matters to your child."},
            {"number": "02", "title": "Compare with clarity", "description": "Put schools side by side to see fees, classes and learning environment."},
            {"number": "03", "title": "Take the next step", "description": "Get guidance on your shortlist and prepare for a school visit."},
        ],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#626F7D", "bgColor": "#FFFFFF"},
    },
    "counsellingForm": {
        "visible": True,
        "badge": "FREE GUIDANCE",
        "title": "Talk to a school counsellor, free",
        "description": "Share your child's class, city and board preference — we'll help you shortlist the best matching schools.",
        "placeholder": "Enter your 10-digit mobile number",
        "buttonText": "Request a call →",
        "footnote": "100% Free Service • Expert response within 2-4 hours",
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#41566B", "buttonColor": "#EC0E58", "buttonTextColor": "#FFFFFF"},
    },
    "recommendedSchools": {
        "visible": True,
        "eyebrow": "Editorial picks",
        "heading": "Recommended Schools",
        "subtext": "Schools with strong parent feedback, transparent fees, and active admissions.",
        "badge": "Picked by our team",
        "buttonText": "View all",
        "schoolIds": [],
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#5C6A7B", "badgeColor": "#0A5C91"},
    },
    "parentGuides": {
        "visible": True,
        "badge": "Parent Guides",
        "heading": "Read before you shortlist",
        "subtext": "Short guides on boards, fees, boarding and admissions, written for parents.",
        "buttonText": "All articles",
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#4A5C70", "bgColor": "#F6F9FC"},
    },
    "forSchoolsCta": {
        "visible": True,
        "badge": "For schools",
        "heading": "Put your campus where parents already compare.",
        "description": "Claim the profile, update fees and photos, and answer enquiries from one desk.",
        "bullet": "Parents see a verified listing, not a brochure PDF.",
        "button1": {"text": "Open institution portal", "link": "/login?role=school"},
        "button2": {"text": "See a live listing", "link": "/schools"},
        "style": {**DEFAULT_STYLE, "headingColor": "#172433", "subtextColor": "#5C6A7B", "bgColor": "#FFFFFF", "buttonColor": "#172433", "buttonTextColor": "#FFFFFF"},
    },
    "faqSection": {
        "visible": True,
        "badge": "Need help?",
        "heading": "Frequently Asked Questions",
        "subtext": "Everything you need to know about discovering, comparing and choosing schools with VidyaVista.",
        "cardTitle": "Still have questions?",
        "cardSubtext": "Our counselling team can help.",
        "ctaText": "Get Counselling →",
        "ctaLink": "#talk-to-us",
        "style": {**DEFAULT_STYLE, "headingColor": "#0B2A47", "subtextColor": "#626F7D"},
    },
    "faqs": [
        {"q": "How do I find the right school for my child?", "a": "Choose your preferred city, school type and board. Explore school profiles, compare facilities and fees, and shortlist the schools that suit your child's needs."},
        {"q": "What is the difference between a day school and a boarding school?", "a": "In a day school, students attend classes and return home after school. In a boarding school, students also live on campus. Day + Boarding options may offer both arrangements."},
        {"q": "Which school boards can I compare on VidyaVista?", "a": "You can explore schools by boards such as CBSE, ICSE, IB and state boards, depending on the schools listed on the platform."},
        {"q": "How can I compare school fees?", "a": "Check each school's fee details and compare available information. Fees may vary by class, academic session and additional charges, so confirm the latest fee structure directly with the school."},
        {"q": "Can I speak to a school counsellor?", "a": "Yes, you can use the counselling request form on VidyaVista. Once the form is connected to the backend, your request can be sent to the counselling team."},
        {"q": "Are the school ratings and reviews verified?", "a": "Review and rating availability depends on the data displayed on each school profile. Check the review source and date, and confirm important information with the school."},
    ],
    "homeEditorial": {
        **copy.deepcopy(DEFAULT_HOME_EDITORIAL),
        "style": {**DEFAULT_STYLE, "bgColor": "#F8FBFE", "headingColor": "#0B2A47", "subtextColor": "#475569", "badgeColor": "#EC0E58"},
    },
    "featuresStrip": {
        "visible": True,
        "ctaText": "Talk to a counsellor →",
        "cards": [
            {"icon": "scale", "title": "Compare schools", "description": "Shortlist and compare boards, fees and facilities side by side."},
            {"icon": "star", "title": "Parent reviews", "description": "Read family feedback before making your decision."},
            {"icon": "compass", "title": "Admission guidance", "description": "Get help understanding documents, dates and campus visits."},
            {"icon": "phone", "title": "Free counselling", "description": "Get guidance to create your personalised school shortlist."},
        ],
        "style": {**DEFAULT_STYLE, "bgColor": "#0B2A47", "headingColor": "#FFFFFF", "subtextColor": "#C5CED8"},
    },
    "footer": {
        "visible": True,
        "tagline": "Helping families discover, compare and choose the right school for their child.",
        "subTagline": "Explore schools by region, board, city and admission needs, all in one place.",
        "email": "hello@vidyavista.in",
        "phone": "+91 91723 93083",
        "whatsapp": "9172393083",
        "newsletterLabel": "Get admission alerts and school guides",
        "newsletterPlaceholder": "Your email address",
        "newsletterButton": "Subscribe",
        "social": [
            {"label": "Instagram", "text": "ig", "url": "#"},
            {"label": "LinkedIn", "text": "in", "url": "#"},
            {"label": "YouTube", "text": "▶", "url": "#"},
            {"label": "X", "text": "X", "url": "#"},
        ],
        "columns": [
            {
                "heading": "Explore",
                "links": [
                    {"label": "Explore All Schools", "href": "/schools"},
                    {"label": "Top Boarding Schools", "href": "/schools?type=Boarding+School"},
                    {"label": "Compare Schools", "href": "/compare"},
                    {"label": "Parent's Guide", "href": "/parents-guide"},
                    {"label": "Blog & Guides", "href": "/blog"},
                ],
            },
            {
                "heading": "Admission Resources",
                "links": [
                    {"label": "School Admission Guide", "href": "/admission-guide"},
                    {"label": "Admission Process", "href": "/admission-process"},
                    {"label": "Documents Required", "href": "/documents-required"},
                    {"label": "School Fees Guide", "href": "/school-fees-guide"},
                    {"label": "FAQs", "href": "/faqs"},
                ],
            },
            {
                "heading": "About VidyaVista",
                "links": [
                    {"label": "About Us", "href": "/about"},
                    {"label": "Contact Us", "href": "/contact"},
                    {"label": "List Your School", "href": "/login?role=school&mode=register"},
                    {"label": "Help & Support", "href": "/support"},
                ],
            },
        ],
        "regions": [
            {"name": "North India", "types": ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"], "cities": ["Delhi NCR", "Gurugram", "Noida", "Dehradun", "Chandigarh", "Jaipur", "Lucknow", "Shimla"]},
            {"name": "South India", "types": ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"], "cities": ["Bengaluru", "Chennai", "Hyderabad", "Kochi", "Coimbatore", "Mysuru", "Visakhapatnam"]},
            {"name": "West India", "types": ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"], "cities": ["Mumbai", "Pune", "Thane", "Nashik", "Nagpur", "Ahmedabad", "Surat", "Vadodara"]},
            {"name": "East India", "types": ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"], "cities": ["Kolkata", "Bhubaneswar", "Patna", "Ranchi", "Guwahati", "Siliguri", "Jamshedpur"]},
        ],
        "disclaimer": "Fees, ratings and facilities shown on VidyaVista are indicative and may change. Please confirm all details directly with the school before applying.",
        "copyright": "VidyaVista. All rights reserved.",
        "style": {**DEFAULT_STYLE, "bgColor": "#0B2A47", "headingColor": "#FFFFFF", "subtextColor": "#CDD4DD"},
    },
    "seo": {
        "title": "VidyaVista | Find the Best Day & Boarding Schools in India",
        "description": "Search day, boarding and day-cum-boarding schools across India. Compare fees, CBSE / ICSE / IB boards, facilities and parent reviews, then enquire for 2027-28 admission.",
        "ogImage": "/logo.png",
    },
}


def merge_homepage_config(raw_sections, page=None):
    """Deep-merge saved CMSPage config with DEFAULT_HOMEPAGE_CONFIG so nothing is ever missing."""
    cfg = copy.deepcopy(DEFAULT_HOMEPAGE_CONFIG)
    sec = raw_sections if isinstance(raw_sections, dict) else {}

    for key, default_val in DEFAULT_HOMEPAGE_CONFIG.items():
        if key in sec and sec[key] is not None:
            saved_val = sec[key]
            if isinstance(default_val, dict) and isinstance(saved_val, dict):
                merged = copy.deepcopy(default_val)
                for k2, v2 in saved_val.items():
                    if k2 == "style" and isinstance(v2, dict):
                        merged["style"] = {**default_val.get("style", DEFAULT_STYLE), **v2}
                    elif v2 is not None and v2 != "":
                        merged[k2] = v2
                    elif k2 == "visible" and isinstance(v2, bool):
                        merged[k2] = v2
                cfg[key] = merged
            else:
                cfg[key] = saved_val

    # Backward compatibility with earlier flat keys
    if page:
        if page.subtitle:
            cfg["hero"]["badge"] = page.subtitle
        if page.title:
            cfg["hero"]["titleLine1"] = page.title
        if sec.get("hero_title_line2"):
            cfg["hero"]["titleLine2"] = sec["hero_title_line2"]
        if page.content_html:
            cfg["hero"]["subtitle"] = page.content_html
        if page.meta_title:
            cfg["seo"]["title"] = page.meta_title
        if page.meta_description:
            cfg["seo"]["description"] = page.meta_description
        if isinstance(page.faqs, list) and len(page.faqs) > 0:
            cfg["faqs"] = page.faqs

    if isinstance(sec.get("state_images"), dict):
        for item in cfg["topStates"]["items"]:
            if sec["state_images"].get(item["name"]):
                item["image"] = sec["state_images"][item["name"]]

    if isinstance(sec.get("city_images"), dict):
        for item in cfg["popularCities"]["items"]:
            if sec["city_images"].get(item["name"]):
                item["image"] = sec["city_images"][item["name"]]

    if sec.get("support_email"):
        cfg["footer"]["email"] = sec["support_email"]
    if sec.get("support_phone"):
        cfg["footer"]["phone"] = sec["support_phone"]
    if sec.get("support_whatsapp"):
        cfg["footer"]["whatsapp"] = sec["support_whatsapp"]

    return _sanitize_vv_colleges_cfg(cfg)


def _sanitize_vv_colleges_cfg(cfg):
    # Ensure Play School is removed and Engineering/Management links exist even on legacy saved CMS records
    nav_items = cfg.get("navbar", {}).get("items")
    if isinstance(nav_items, list):
        has_eng = any(isinstance(i, dict) and "engineering" in str(i.get("link", "") + i.get("label", "")).lower() for i in nav_items)
        has_mgmt = any(isinstance(i, dict) and "management" in str(i.get("link", "") + i.get("label", "")).lower() for i in nav_items)
        if not has_eng or not has_mgmt:
            out_nav = []
            inserted = False
            for it in nav_items:
                out_nav.append(it)
                if not inserted and isinstance(it, dict) and str(it.get("label", "")).strip().lower() == "schools":
                    if not has_eng:
                        out_nav.append({"label": "Engineering", "link": "/schools?type=Engineering", "visible": True})
                    if not has_mgmt:
                        out_nav.append({"label": "Management", "link": "/schools?type=Management", "visible": True})
                    inserted = True
            if not inserted:
                if not has_eng:
                    out_nav.append({"label": "Engineering", "link": "/schools?type=Engineering", "visible": True})
                if not has_mgmt:
                    out_nav.append({"label": "Management", "link": "/schools?type=Management", "visible": True})
            cfg["navbar"]["items"] = out_nav
    tabs = cfg.get("searchCard", {}).get("tabs")
    if isinstance(tabs, list):
        cleaned = [t for t in tabs if isinstance(t, dict) and "play" not in str(t.get("type", "") + t.get("shortLabel", "")).lower()]
        if not any("engineering" in str(t.get("type", "")).lower() for t in cleaned):
            cleaned.append({"type": "Engineering Colleges", "shortLabel": "Engineering", "icon": "atom"})
        if not any("management" in str(t.get("type", "")).lower() for t in cleaned):
            cleaned.append({"type": "Management Colleges", "shortLabel": "Management", "icon": "bulb"})
        cfg["searchCard"]["tabs"] = cleaned
    titems = cfg.get("ticker", {}).get("items")
    if isinstance(titems, list):
        cfg["ticker"]["items"] = [it for it in titems if isinstance(it, dict) and "play" not in str(it.get("label", "")).lower()]
    fcards = cfg.get("findYourFit", {}).get("cards")
    if isinstance(fcards, list):
        cleaned_cards = [c for c in fcards if isinstance(c, dict) and "play" not in str(c.get("title", "") + c.get("link", "")).lower()]
        if not any("engineering" in str(c.get("title", "")).lower() for c in cleaned_cards):
            cleaned_cards.append({"title": "Engineering Colleges", "description": "Compare top B.Tech & M.Tech campuses by cutoffs, fees and placements.", "link": "/schools?type=Engineering", "image": "", "icon": "atom"})
        if not any("management" in str(c.get("title", "")).lower() for c in cleaned_cards):
            cleaned_cards.append({"title": "Management Colleges", "description": "Explore MBA & PGDM institutions with ROI, CAT/MAT cutoffs and recruiters.", "link": "/schools?type=Management", "image": "", "icon": "bulb"})
        cfg["findYourFit"]["cards"] = cleaned_cards
    regions = cfg.get("footer", {}).get("regions")
    if isinstance(regions, list):
        for reg in regions:
            if isinstance(reg, dict) and isinstance(reg.get("types"), list):
                tlist = [t for t in reg["types"] if "play" not in str(t).lower()]
                if "Engineering Colleges" not in tlist:
                    tlist.append("Engineering Colleges")
                if "Management Colleges" not in tlist:
                    tlist.append("Management Colleges")
                reg["types"] = tlist
    return cfg
