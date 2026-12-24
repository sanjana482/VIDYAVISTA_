from django.contrib import admin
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
)


class CollegeCourseInline(admin.TabularInline):
    model = CollegeCourse
    extra = 0
    fields = ("degree", "specialization", "level", "duration", "fee_raw_text")


class CourseFeeInline(admin.TabularInline):
    model = CourseFee
    extra = 0
    fields = ("fee_type", "label", "annual_fee_min_inr", "annual_fee_max_inr", "raw_text")


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "city",
        "state",
        "sections_badge",
        "ownership",
        "average_package_lpa",
        "rating",
        "is_verified",
        "is_featured",
        "status",
    )
    list_filter = ("status", "is_verified", "is_featured", "top_rated", "ownership", "state")
    search_fields = ("name", "popular_name", "city", "state", "slug", "affiliation")
    list_editable = ("is_verified", "is_featured", "status")
    readonly_fields = ("canonical_key", "view_count", "created_at", "updated_at")
    inlines = [CollegeCourseInline, CourseFeeInline]
    list_per_page = 30

    @admin.display(description="Sections")
    def sections_badge(self, obj):
        secs = ", ".join(s.title() for s in (obj.sections or [])) or "—"
        return format_html(
            '<span style="background:#EEF8FE;color:#0B2A47;padding:3px 10px;border-radius:999px;font-weight:700;font-size:11px;">{}</span>',
            secs,
        )


@admin.register(CollegeCategorySettings)
class CollegeCategorySettingsAdmin(admin.ModelAdmin):
    list_display = ("__str__", "play_school_enabled", "boarding_enabled", "day_enabled", "engineering_enabled", "management_enabled", "updated_at")


admin.site.register(CollegePlacement)
admin.site.register(CollegeCutoff)
admin.site.register(CollegeRanking)
admin.site.register(CollegeFAQ)
