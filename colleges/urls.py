from django.urls import re_path
from . import views

urlpatterns = [
    re_path(r"^colleges/?$", views.CollegeListView.as_view()),
    re_path(r"^colleges/facets/?$", views.CollegeFacetsView.as_view()),
    re_path(r"^colleges/sitemap/?$", views.CollegeSitemapView.as_view()),
    re_path(r"^colleges/(?P<id_or_slug>[^/]+)/view/?$", views.CollegeViewTrackView.as_view()),
    re_path(r"^colleges/(?P<id_or_slug>[^/]+)/?$", views.CollegeDetailView.as_view()),
    re_path(r"^category-config/?$", views.CategoryConfigView.as_view()),
]
