from colleges.admin_views import import_colleges_json_view, category_manager_view

import os
from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve
from django.http import JsonResponse
from schools.views import health
from schools.dashboard import dashboard_data
from schools.homepage_admin import homepage_content_view, homepage_schools_search, admin_upload_image
from schools.cms_pages_admin import cms_pages_studio_view
from schools.site_studio_admin import site_studio_view, view_count_settings_view
from schools.listing_seo_admin import listing_seo_studio_view
from schools.seo_landing_hub_admin import seo_landing_hub_view
from schools.email_studio import email_templates_studio_view, broadcast_studio_view
from schools.mailcow_admin import mailboxes_studio_view
import schools.admin_accounts  # noqa: F401

def home(request):
    return JsonResponse({
        "message": "VidyaVista API is running",
        "status": "success",
    })

urlpatterns = [
    path("", home, name="home"),
    path("admin/dashboard-data/", admin.site.admin_view(dashboard_data), name="vv_dashboard_data"),
    path("admin/homepage-content/", admin.site.admin_view(homepage_content_view), name="vv_homepage_content"),
    path("admin/homepage-schools-search/", admin.site.admin_view(homepage_schools_search), name="vv_homepage_schools_search"),
    path("admin/upload-image/", admin.site.admin_view(admin_upload_image), name="vv_admin_upload_image"),
    path("admin/cms-pages-studio/", admin.site.admin_view(cms_pages_studio_view), name="vv_cms_pages_studio"),
    path("admin/site-studio/", admin.site.admin_view(site_studio_view), name="vv_site_studio"),
    path("admin/view-count-settings/", admin.site.admin_view(view_count_settings_view), name="vv_view_count_settings"),
    path("admin/listing-seo-studio/", admin.site.admin_view(listing_seo_studio_view), name="vv_listing_seo_studio"),
    path("admin/seo-landing-hub/", admin.site.admin_view(seo_landing_hub_view), name="vv_seo_landing_hub"),
    path("admin/email-templates-studio/", admin.site.admin_view(email_templates_studio_view), name="vv_email_templates_studio"),
    path("admin/mailboxes-studio/", admin.site.admin_view(mailboxes_studio_view), name="vv_mailboxes_studio"),
    path("admin/broadcast-studio/", admin.site.admin_view(broadcast_studio_view), name="vv_broadcast_studio"),
    path("admin/colleges/import-json/", admin.site.admin_view(import_colleges_json_view), name="vv_colleges_import_json"),
    path("admin/colleges/categories/", admin.site.admin_view(category_manager_view), name="vv_colleges_category_manager"),
    path("admin/", admin.site.urls),   
    path("api/health/", health),
    path("api/", include("schools.urls")),
    path("api/", include("colleges.urls")),
]

# local /media serving (Cloudinary use ho raha ho to iski zarurat nahi)
if not os.getenv("CLOUDINARY_URL"):
    urlpatterns += [re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
