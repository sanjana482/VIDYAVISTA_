from django.contrib import admin, messages
from django.db.models import F
from django.utils.html import format_html
from .models import (
    College,
    CollegeCategorySettings,
    CollegeCourse,
    CourseFee,
    CollegePlacement,
    CollegeCutoff,
    CollegeRanking,
    CollegeFAQ,
    CollegeHighlight,
    CollegeEntranceExam,
)


class CollegeCourseInline(admin.TabularInline):
    model = CollegeCourse
    extra = 0
    fields = ("degree", "specialization", "level", "duration", "fee_raw_text")


class CourseFeeInline(admin.TabularInline):
    model = CourseFee
    extra = 0
    fields = ("fee_type", "label", "annual_fee_min_inr", "annual_fee_max_inr", "raw_text")


class CollegeHighlightInline(admin.TabularInline):
    model = CollegeHighlight
    extra = 0
    fields = ("label", "value", "order")


class CollegeFAQInline(admin.StackedInline):
    model = CollegeFAQ
    extra = 0
    fields = ("question", "answer", "order")


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "city",
        "state",
        "sections_badge",
        "ownership",
        "rating",
        "is_featured",
        "is_recommended",
        "top_rated",
        "is_verified",
        "status",
        "extra_reviews",
        "manual_rating",
        "real_views_display",
        "extra_views",
        "total_views_display",
    )
    list_filter = (
        "status",
        "is_featured",
        "is_recommended",
        "top_rated",
        "is_verified",
        "ownership",
        "state",
    )
    search_fields = ("name", "popular_name", "city", "state", "locality", "slug", "affiliation")
    list_editable = (
        "is_featured",
        "is_recommended",
        "top_rated",
        "is_verified",
        "status",
        "extra_reviews",
        "manual_rating",
        "extra_views",
    )
    readonly_fields = (
        "canonical_key",
        "slug",
        "view_count",
        "real_views_display",
        "total_views_display",
        "created_at",
        "updated_at",
    )
    inlines = [CollegeCourseInline, CourseFeeInline, CollegeHighlightInline, CollegeFAQInline]
    list_per_page = 30

    fieldsets = (
        (
            "1. Basic Details",
            {
                "fields": (
                    ("name", "popular_name"),
                    ("city", "state"),
                    ("locality", "address", "pincode"),
                    ("sections", "streams", "specialties"),
                    ("institution_type", "ownership", "established_year"),
                    ("affiliation", "accreditation"),
                    "status",
                )
            },
        ),
        (
            "2. Homepage Sections (Tick Karo)",
            {
                "fields": (("is_featured", "is_recommended", "top_rated", "is_verified"),),
                "description": (
                    'Featured = Homepage "Featured Colleges" & Listing Spotlight. '
                    'Recommended = Homepage "Recommended Colleges". '
                    "Unchecked items will NOT appear in Featured or Recommended."
                ),
            },
        ),
        (
            "3. Ratings, Reviews & Views (Real + Admin Boost)",
            {
                "fields": (
                    ("rating", "manual_rating", "extra_reviews"),
                    ("view_count", "real_views_display", "extra_views", "total_views_display"),
                ),
                "description": (
                    "Manual rating overrides base rating when set. Extra reviews and Extra views are added directly to public totals."
                ),
            },
        ),
        (
            "4. Placements, Media & Overview",
            {
                "fields": (
                    ("average_package_lpa", "highest_package_lpa", "median_package_lpa", "placement_percent"),
                    ("logo", "logo_url"),
                    ("cover_image", "cover_image_url"),
                    "description",
                    "campus_description",
                )
            },
        ),
        (
            "5. SEO Metadata",
            {
                "classes": ("collapse",),
                "fields": (
                    "seo_title",
                    "seo_description",
                    "focus_keyword",
                    "canonical_url",
                    "meta_robots",
                    "image_alt_text",
                ),
            },
        ),
        (
            "System Info",
            {
                "classes": ("collapse",),
                "fields": ("canonical_key", "slug", "created_at", "updated_at"),
            },
        ),
    )

    actions = [
        "mark_featured",
        "unmark_featured",
        "mark_recommended",
        "unmark_recommended",
        "mark_top_rated",
        "boost_views_500",
        "set_status_published",
    ]

    @admin.display(description="Sections")
    def sections_badge(self, obj):
        secs = ", ".join(s.title() for s in (obj.sections or [])) or "—"
        return format_html(
            '<span style="background:#EEF8FE;color:#0B2A47;padding:3px 10px;border-radius:999px;font-weight:700;font-size:11px;">{}</span>',
            secs,
        )

    @admin.display(description="REAL VIEWS")
    def real_views_display(self, obj):
        return int(getattr(obj, "view_count", 0) or 0)

    @admin.display(description="TOTAL VIEWS")
    def total_views_display(self, obj):
        return int(getattr(obj, "view_count", 0) or 0) + int(getattr(obj, "extra_views", 0) or 0)

    @admin.action(description="Mark selected colleges as Featured")
    def mark_featured(self, request, queryset):
        n = queryset.update(is_featured=True)
        messages.success(request, f"{n} college(s) marked as Featured.")

    @admin.action(description="Remove selected colleges from Featured")
    def unmark_featured(self, request, queryset):
        n = queryset.update(is_featured=False)
        messages.success(request, f"{n} college(s) removed from Featured.")

    @admin.action(description="Mark selected colleges as Recommended")
    def mark_recommended(self, request, queryset):
        n = queryset.update(is_recommended=True)
        messages.success(request, f"{n} college(s) marked as Recommended.")

    @admin.action(description="Remove selected colleges from Recommended")
    def unmark_recommended(self, request, queryset):
        n = queryset.update(is_recommended=False)
        messages.success(request, f"{n} college(s) removed from Recommended.")

    @admin.action(description="Mark selected colleges as Top Rated")
    def mark_top_rated(self, request, queryset):
        n = queryset.update(top_rated=True)
        messages.success(request, f"{n} college(s) marked as Top Rated.")

    @admin.action(description="Boost Extra Views by +500")
    def boost_views_500(self, request, queryset):
        n = queryset.update(extra_views=F("extra_views") + 500)
        messages.success(request, f"Added +500 extra views to {n} college(s).")

    @admin.action(description="Set status to Published")
    def set_status_published(self, request, queryset):
        n = queryset.update(status="published")
        messages.success(request, f"{n} college(s) set to Published.")


@admin.register(CollegeCategorySettings)
class CollegeCategorySettingsAdmin(admin.ModelAdmin):
    list_display = (
        "__str__",
        "play_school_enabled",
        "boarding_enabled",
        "day_enabled",
        "engineering_enabled",
        "management_enabled",
        "updated_at",
    )


admin.site.register(CollegePlacement)
admin.site.register(CollegeCutoff)
admin.site.register(CollegeRanking)
admin.site.register(CollegeFAQ)
admin.site.register(CollegeEntranceExam)
