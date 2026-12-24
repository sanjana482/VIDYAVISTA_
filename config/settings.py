import os
from pathlib import Path
from dotenv import load_dotenv
from datetime import timedelta
import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', 'dev-only-change-this-secret-before-deploying')
DEBUG = (os.getenv('DJANGO_DEBUG') or os.getenv('DEBUG') or 'False').lower() == 'true'
ALLOWED_HOSTS = [
    "vv-backend-xcpp.onrender.com",
    "vidyavista-be.onrender.com",
    "vidyavista.vercel.app",
    "localhost",
    "127.0.0.1",
]
_extra_hosts = os.getenv("ALLOWED_HOSTS") or os.getenv("DJANGO_ALLOWED_HOSTS")
if _extra_hosts:
    for h in _extra_hosts.split(","):
        h = h.strip()
        if h and h not in ALLOWED_HOSTS:
            ALLOWED_HOSTS.append(h)
_render_host = os.getenv("RENDER_EXTERNAL_HOSTNAME")
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)
    
print("DEBUG:", DEBUG)
print("ALLOWED_HOSTS:", ALLOWED_HOSTS)
INSTALLED_APPS = [
    'jazzmin','django.contrib.admin','django.contrib.auth','django.contrib.contenttypes','django.contrib.sessions',
    'django.contrib.messages','django.contrib.staticfiles','rest_framework','rest_framework_simplejwt.token_blacklist','corsheaders','schools',
    'colleges',
]
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware','whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware','django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware','django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware','django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'schools.admin_captcha_middleware.AdminCaptchaMiddleware',
]
DEBUG_PROPAGATE_EXCEPTIONS = False
ROOT_URLCONF = 'config.urls'
TEMPLATES = [{'BACKEND':'django.template.backends.django.DjangoTemplates','DIRS': [BASE_DIR / 'templates'],'APP_DIRS':True,'OPTIONS':{'context_processors':['django.template.context_processors.debug','django.template.context_processors.request','django.contrib.auth.context_processors.auth','django.contrib.messages.context_processors.messages','schools.admin_menu.vv_admin_menu']}}]
WSGI_APPLICATION = 'config.wsgi.application'
_db_url = os.getenv('DATABASE_URL', '')
_db_host = _db_url.split('@')[-1].split('/')[0].split(':')[0] if '@' in _db_url else ''
_ssl_req = (not DEBUG) and _db_url.startswith('postgres') and ('.' in _db_host)
DATABASES = {'default': dj_database_url.config(default=_db_url or ('sqlite:///' + str(BASE_DIR / 'db.sqlite3')), conn_max_age=600, ssl_require=_ssl_req)}
AUTH_PASSWORD_VALIDATORS = [
 {'NAME':'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
 {'NAME':'django.contrib.auth.password_validation.MinimumLengthValidator'},
 {'NAME':'django.contrib.auth.password_validation.CommonPasswordValidator'},
 {'NAME':'django.contrib.auth.password_validation.NumericPasswordValidator'},
]
LANGUAGE_CODE='en-us'; TIME_ZONE='Asia/Kolkata'; USE_I18N=True; USE_TZ=True
STATIC_URL='static/'; STATIC_ROOT=BASE_DIR/'staticfiles'; DEFAULT_AUTO_FIELD='django.db.models.BigAutoField'
LOGIN_REDIRECT_URL = '/admin/'
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "https://vidyavista.vercel.app",
    "https://vidyavista-delta.vercel.app",
    "https://vidyavista.in",
    "https://www.vidyavista.in",
]
_extra_cors = os.getenv("CORS_ALLOWED_ORIGINS")
if _extra_cors:
    for c in _extra_cors.split(","):
        c = c.strip()
        if c and c not in CORS_ALLOWED_ORIGINS:
            CORS_ALLOWED_ORIGINS.append(c)
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://vidyavista.*\.vercel\.app$",
]
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = [
    o for o in CORS_ALLOWED_ORIGINS if o.startswith("https://") or o.startswith("http://")
] + ["https://*.vercel.app", "https://*.onrender.com"]
CORS_ALLOW_ALL_ORIGINS = DEBUG
REST_FRAMEWORK={
 'DEFAULT_AUTHENTICATION_CLASSES':('rest_framework_simplejwt.authentication.JWTAuthentication',),
 'DEFAULT_PERMISSION_CLASSES':('rest_framework.permissions.AllowAny',),
 'DEFAULT_PAGINATION_CLASS':'rest_framework.pagination.PageNumberPagination','PAGE_SIZE':50,
}
SIMPLE_JWT={'ACCESS_TOKEN_LIFETIME':timedelta(days=7),'REFRESH_TOKEN_LIFETIME':timedelta(days=30),'ROTATE_REFRESH_TOKENS':True,'BLACKLIST_AFTER_ROTATION':True}

JAZZMIN_SETTINGS = {
    "site_title": "VidyaVista Admin Portal",
    "site_header": "VidyaVista",
    "site_brand": "",
    "welcome_sign": "Welcome to VidyaVista Administration Portal",
    "copyright": "VidyaVista",
    "site_logo": "schools/img/logo.png",
    "login_logo": "schools/img/logo.png",
    "site_logo_classes": "img-fluid",
    "site_icon": "schools/img/logo.png",
    "show_ui_builder": False,
    "changeform_format": "single",
    "custom_css": "schools/css/custom_admin.css",
    "custom_js": "schools/js/custom_admin.js",
    "navigation_expanded": True,
    "order_with_respect_to": [
        "schools",
        "colleges",
        "schools.counsellorlead",
        "schools.schoolaccount",
        "schools.parentprofile",
        "schools.enquiry",
        "schools.plan",
        "schools.schoolmembership",
        "schools.invoice",
        "schools.school",
        "schools.review",
        "schools.locationpage",
        "schools.curatedrankingpage",
        "schools.coupon",
        "schools.blogpost",
    ],
    "hide_apps": ["token_blacklist", "auth"],
    "hide_models": ["auth.Group", "auth.User"],
    "usermenu_links": [
        {"name": "Admin Accounts & Access", "url": "admin:auth_user_changelist", "icon": "fas fa-user-shield"},
        {"name": "Change My Password", "url": "admin:password_change", "icon": "fas fa-key"},
    ],
    "topmenu_links": [
        {"name": "Dashboard", "url": "admin:index"},
        {"name": "Homepage Content", "url": "/admin/homepage-content/"},
        {"name": "Counsellor Leads", "model": "schools.CounsellorLead"},
        {"name": "School Owners & Approvals", "model": "schools.SchoolAccount"},
        {"name": "Parent Accounts", "model": "schools.ParentProfile"},
        {"name": "Plans & Subscriptions", "model": "schools.SchoolMembership"},
        {"name": "Enquiries & Leads", "model": "schools.Enquiry"},
        {"name": "View Website", "url": "https://vidyavista.vercel.app", "new_window": True},
    ],
    "custom_links": {
        "schools": [
            {"name": "Site: Logo & Favicon", "url": "/admin/site-studio/?tab=siteIdentity", "icon": "fas fa-image"},
            {"name": "Site: Banner & Text (Homepage)", "url": "/admin/homepage-content/", "icon": "fas fa-home"},
            {"name": "Site: Email Settings", "url": "/admin/site-studio/?tab=emailSettings", "icon": "fas fa-at"},
            {"name": "Site: Basic (Footer, Tax, Contacts, Social)", "url": "/admin/site-studio/?tab=basicSettings", "icon": "fas fa-sliders-h"},
            {"name": "Site: View Count Settings", "url": "/admin/view-count-settings/", "icon": "fas fa-eye"},
            {"name": "Colleges: Import JSON", "url": "/admin/colleges/import-json/", "icon": "fas fa-file-upload"},
            {"name": "Categories: Remove Play", "url": "/admin/colleges/categories/", "icon": "fas fa-sliders-h"},
            {"name": "SEO: Listing SEO Studio", "url": "/admin/listing-seo-studio/", "icon": "fas fa-search-location"},
            {"name": "SEO: Landing Pages Hub", "url": "/admin/seo-landing-hub/", "icon": "fas fa-globe"},
            {"name": "SEO: Top School Page Landing", "url": "/admin/schools/curatedrankingpage/", "icon": "fas fa-trophy"},
            {"name": "SEO: Info Pages (About, Privacy, Terms)", "url": "/admin/cms-pages-studio/", "icon": "fas fa-file-alt"},
            {"name": "Email Templates (Word Editor)", "url": "/admin/email-templates-studio/", "icon": "fas fa-envelope-open-text"},
            {"name": "Broadcast (Promotion Emails)", "url": "/admin/broadcast-studio/", "icon": "fas fa-bullhorn"},
        ]
    },
    "icons": {
        "schools": "fas fa-university",
        "schools.counsellorlead": "fas fa-headset",
        "schools.school": "fas fa-school",
        "schools.schoolaccount": "fas fa-user-check",
        "schools.owner": "fas fa-user-tie",
        "schools.parentprofile": "fas fa-user-graduate",
        "schools.enquiry": "fas fa-envelope-open-text",
        "schools.plan": "fas fa-layer-group",
        "schools.schoolmembership": "fas fa-credit-card",
        "schools.invoice": "fas fa-file-invoice",
        "schools.coupon": "fas fa-tag",
        "schools.shortlist": "fas fa-bookmark",
        "schools.leadmessage": "fas fa-comments",
        "schools.review": "fas fa-star",
        "schools.locationpage": "fas fa-map-marked-alt",
        "schools.curatedrankingpage": "fas fa-bullhorn",
        "schools.cmspage": "fas fa-file-alt",
        "schools.emailotp": "fas fa-shield-alt",
        "schools.blogpost": "fas fa-newspaper",
        "auth": "fas fa-users-cog",
        "auth.user": "fas fa-user-shield",
        "auth.group": "fas fa-users",
        "token_blacklist": "fas fa-key",
    },
}
JAZZMIN_UI_TWEAKS = {
    "theme": "flatly",
    "navbar": "navbar-white navbar-light",
    "no_navbar_border": True,
    "sidebar": "sidebar-dark-primary",
    "brand_colour": "navbar-primary",
    "accent": "accent-primary",
    "sidebar_nav_flat_style": True,
    "navbar_fixed": True,
    "sidebar_fixed": True,
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{asctime} {levelname} {name}: {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": "ERROR",
            "propagate": False,
        },
    },
}

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
if os.getenv('CLOUDINARY_URL'):
    INSTALLED_APPS += ['cloudinary_storage', 'cloudinary']
    STORAGES = {
        'default': {'BACKEND': 'cloudinary_storage.storage.MediaCloudinaryStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
REST_FRAMEWORK['DEFAULT_THROTTLE_RATES'] = {'admin_login': '60/min'}
REST_FRAMEWORK['EXCEPTION_HANDLER'] = 'schools.admin_api.api_exception_handler'
DATA_UPLOAD_MAX_MEMORY_SIZE = 12 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 12 * 1024 * 1024

# ---- Email / Gmail SMTP Configuration for Registration OTP Verification ----
EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "django.core.mail.backends.smtp.EmailBackend")
EMAIL_HOST = os.getenv("EMAIL_HOST", "smtp.gmail.com")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_USE_TLS = os.getenv("EMAIL_USE_TLS", "True").lower() == "true"
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "").strip()
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "").replace(" ", "").strip()
DEFAULT_FROM_EMAIL = os.getenv(
    "DEFAULT_FROM_EMAIL",
    f"VidyaVista <{EMAIL_HOST_USER}>" if EMAIL_HOST_USER else "VidyaVista <noreply@vidyavista.in>",
)
EMAIL_TIMEOUT = 15


# --- VV_WORKFLOW_V4_CORS: allow Vercel + custom production domains dynamically ---
_vv_extra_origins = [
    "https://vidyavista-delta.vercel.app",
    "https://vidyavista.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
_vv_env_fe = os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
if _vv_env_fe and _vv_env_fe.startswith(("http://", "https://")):
    _vv_extra_origins.append(_vv_env_fe)
_vv_extra_env = os.environ.get("EXTRA_CORS_ORIGINS", "")
for _o in _vv_extra_env.split(","):
    _o = _o.strip().rstrip("/")
    if _o.startswith(("http://", "https://")):
        _vv_extra_origins.append(_o)

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGINS = list(dict.fromkeys(list(globals().get("CORS_ALLOWED_ORIGINS", [])) + _vv_extra_origins))
CORS_ALLOWED_ORIGIN_REGEXES = list(dict.fromkeys(list(globals().get("CORS_ALLOWED_ORIGIN_REGEXES", [])) + [
    r"^https://.*\.vercel\.app$",
]))
CSRF_TRUSTED_ORIGINS = list(dict.fromkeys(list(globals().get("CSRF_TRUSTED_ORIGINS", [])) + _vv_extra_origins + [
    "https://*.vercel.app",
    "https://*.onrender.com",
]))
