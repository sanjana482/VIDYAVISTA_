"""
VidyaVista admin sidebar menu.

Menu badalna ho to sirf neeche ADMIN_MENU list edit karo - kisi aur file mein
kuch nahi badalna. Har item ya to:
  {"name": ..., "icon": ..., "model": "school"}            -> Django model list page
  {"name": ..., "icon": ..., "path": "/admin/xyz/"}        -> custom studio page
  {"name": ..., "icon": ..., "path": "/admin/xyz/", "tab": "abc"}  -> studio page ka ?tab=abc
Group = {"name": ..., "icon": ..., "children": [ ...items... ]}
"""
from django.urls import NoReverseMatch, reverse

ADMIN_MENU = [
    {"name": "Dashboard", "icon": "fas fa-th-large", "path": "/admin/", "exact": True},
    {
        "name": "Site Settings", "icon": "fas fa-cog",
        "children": [
            {"name": "Logo & Favicon", "icon": "fas fa-image", "path": "/admin/site-studio/", "tab": "siteIdentity"},
            {"name": "Banner & Text", "icon": "fas fa-home", "path": "/admin/homepage-content/"},
            {"name": "Email", "icon": "fas fa-at", "path": "/admin/site-studio/", "tab": "emailSettings"},
            {"name": "Basic Settings (Footer, Tax, Contact)", "icon": "fas fa-sliders-h", "path": "/admin/site-studio/", "tab": "basicSettings"},
        ],
    },
    {
        "name": "School", "icon": "fas fa-school",
        "children": [
            {"name": "All Schools", "icon": "fas fa-school", "model": "school"},
            {"name": "School Owners", "icon": "fas fa-user-tie", "model": "schoolaccount"},
            {"name": "Counsellor Requests", "icon": "fas fa-headset", "model": "counsellorlead"},
            {"name": "Reviews", "icon": "fas fa-star", "model": "review"},
        ],
    },
    {
        "name": "Colleges (Eng & Mgmt)", "icon": "fas fa-graduation-cap",
        "children": [
            {"name": "All Colleges", "icon": "fas fa-university", "path": "/admin/colleges/college/"},
            {"name": "Import Colleges JSON", "icon": "fas fa-file-upload", "path": "/admin/colleges/import-json/"},
            {"name": "Category Manager (Remove Play)", "icon": "fas fa-sliders-h", "path": "/admin/colleges/categories/"},
        ],
    },
    {
        "name": "Leads", "icon": "fas fa-inbox",
        "children": [
            {"name": "Parents", "icon": "fas fa-user-graduate", "model": "parentprofile"},
            {"name": "Enquiries", "icon": "fas fa-envelope-open-text", "model": "enquiry"},
            {"name": "Counsellor Requests", "icon": "fas fa-headset", "model": "counsellorlead"},
        ],
    },
    {
        "name": "Plans", "icon": "fas fa-credit-card",
        "children": [
            {"name": "School Memberships", "icon": "fas fa-id-card", "model": "schoolmembership"},
            {"name": "Invoices", "icon": "fas fa-file-invoice", "model": "invoice"},
            {"name": "Membership Plans", "icon": "fas fa-layer-group", "model": "plan"},
            {"name": "Coupons", "icon": "fas fa-tag", "model": "coupon"},
        ],
    },
    {
        "name": "SEO", "icon": "fas fa-search",
        "children": [
            {"name": "Listing SEO Studio", "icon": "fas fa-search-location", "path": "/admin/listing-seo-studio/"},
            {"name": "SEO Landing Pages", "icon": "fas fa-globe", "path": "/admin/seo-landing-hub/"},
            {"name": "Top School Pages", "icon": "fas fa-trophy", "model": "curatedrankingpage"},
            {"name": "Info Pages", "icon": "fas fa-file-alt", "path": "/admin/cms-pages-studio/"},
        ],
    },
    {"name": "Email Accounts (Mailboxes)", "icon": "fas fa-mail-bulk", "path": "/admin/mailboxes-studio/"},
    {"name": "Email Templates", "icon": "fas fa-envelope", "path": "/admin/email-templates-studio/"},
    {"name": "Broadcast", "icon": "fas fa-bullhorn", "path": "/admin/broadcast-studio/"},
    {"name": "Blog", "icon": "fas fa-newspaper", "model": "blogpost"},
]


def _can_see(user, model):
    return user.is_superuser or user.has_perm(f"schools.view_{model}") or user.has_perm(f"schools.change_{model}")


def _resolve(item, user, path, tab):
    """Return a render-ready dict for one link, or None if hidden / not resolvable."""
    out = {"name": item["name"], "icon": item["icon"]}
    if "model" in item:
        if not _can_see(user, item["model"]):
            return None
        try:
            url = reverse(f"admin:schools_{item['model']}_changelist")
        except NoReverseMatch:
            return None
        out["url"] = url
        out["active"] = path.startswith(url)
    else:
        base = item["path"]
        if item.get("tab"):
            out["url"] = f"{base}?tab={item['tab']}"
            out["active"] = path.rstrip("/") == base.rstrip("/") and tab == item["tab"]
        else:
            out["url"] = base
            out["active"] = path == base if item.get("exact") else path.startswith(base)
    return out


def vv_admin_menu(request):
    """Context processor: adds `vv_menu` for the admin sidebar."""
    user = getattr(request, "user", None)
    if not (user and user.is_authenticated and user.is_staff and request.path.startswith("/admin")):
        return {}
    path, tab = request.path, request.GET.get("tab", "")
    menu = []
    for entry in ADMIN_MENU:
        if "children" in entry:
            kids = [k for k in (_resolve(c, user, path, tab) for c in entry["children"]) if k]
            if kids:
                menu.append({
                    "name": entry["name"], "icon": entry["icon"], "children": kids,
                    "open": any(k["active"] for k in kids),
                })
        else:
            link = _resolve(entry, user, path, tab)
            if link:
                menu.append(link)
    return {"vv_menu": menu}