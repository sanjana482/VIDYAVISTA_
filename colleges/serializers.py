from rest_framework import serializers
from .models import (
    College,
    CollegeCourse,
    CourseFee,
    CollegePlacement,
    CollegeRecruiter,
    CollegeCutoff,
    CollegeRanking,
    CollegeScholarship,
    CollegeFacility,
    CollegeHighlight,
    CollegeContact,
    CollegeImportantDate,
    CollegeEntranceExam,
    CollegeFAQ,
    CollegeSocialLink,
    CollegeDocument,
    CollegeImage,
)


def _abs_url(url, request):
    if not url:
        return ""
    s = str(url).strip()
    if not s or s.lower() in ("null", "undefined", "none"):
        return ""
    if s.startswith(("http://", "https://", "data:", "blob:")):
        return s
    if s.startswith("//"):
        return "https:" + s
    if request:
        return request.build_absolute_uri(s if s.startswith("/") else "/" + s)
    return s


class CollegeCourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCourse
        fields = "__all__"


class CourseFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseFee
        fields = "__all__"


class CollegePlacementSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegePlacement
        fields = "__all__"


class CollegeRecruiterSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRecruiter
        fields = "__all__"


class CollegeCutoffSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCutoff
        fields = "__all__"


class CollegeRankingSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRanking
        fields = "__all__"


class CollegeScholarshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeScholarship
        fields = "__all__"


class CollegeFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFacility
        fields = "__all__"


class CollegeHighlightSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeHighlight
        fields = "__all__"


class CollegeContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeContact
        fields = "__all__"


class CollegeImportantDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImportantDate
        fields = "__all__"


class CollegeEntranceExamSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeEntranceExam
        fields = "__all__"


class CollegeFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFAQ
        fields = "__all__"


class CollegeSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeSocialLink
        fields = "__all__"


class CollegeDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeDocument
        fields = "__all__"


class CollegeImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImage
        fields = "__all__"


class CollegeListSerializer(serializers.ModelSerializer):
    effective_rating = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    min_fee_inr = serializers.SerializerMethodField()
    max_fee_inr = serializers.SerializerMethodField()
    courses_count = serializers.SerializerMethodField()
    top_courses = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    ranking_badge = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            "id",
            "slug",
            "canonical_key",
            "name",
            "popular_name",
            "city",
            "state",
            "locality",
            "sections",
            "streams",
            "specialties",
            "institution_type",
            "ownership",
            "established_year",
            "affiliation",
            "accreditation",
            "logo_url",
            "cover_image_url",
            "highest_package_lpa",
            "average_package_lpa",
            "median_package_lpa",
            "placement_percent",
            "rating",
            "effective_rating",
            "effective_views",
            "effective_reviews_count",
            "is_verified",
            "is_featured",
            "is_recommended",
            "top_rated",
            "min_fee_inr",
            "max_fee_inr",
            "courses_count",
            "top_courses",
            "exams",
            "short_description",
            "ranking_badge",
        ]

    def get_effective_rating(self, obj):
        return round(obj.effective_rating, 1)

    def get_effective_views(self, obj):
        return obj.effective_views

    def get_effective_reviews_count(self, obj):
        return int(obj.extra_reviews or 0)

    def _fee_numbers(self, obj):
        nums = []
        for f in obj.fees.all():
            for attr in ("annual_fee_min_inr", "amount_min_inr", "total_fee_min_inr"):
                val = getattr(f, attr, None)
                if val and val > 0:
                    nums.append(int(val))
                    break
        if not nums:
            for c in obj.courses.all():
                if c.fee_min_inr and c.fee_min_inr > 0:
                    nums.append(int(c.fee_min_inr))
        return nums

    def get_min_fee_inr(self, obj):
        nums = self._fee_numbers(obj)
        return min(nums) if nums else None

    def get_max_fee_inr(self, obj):
        nums = []
        for f in obj.fees.all():
            for attr in ("annual_fee_max_inr", "amount_max_inr", "total_fee_max_inr", "annual_fee_min_inr", "amount_min_inr"):
                val = getattr(f, attr, None)
                if val and val > 0:
                    nums.append(int(val))
                    break
        if not nums:
            for c in obj.courses.all():
                val = c.fee_max_inr or c.fee_min_inr
                if val and val > 0:
                    nums.append(int(val))
        return max(nums) if nums else None

    def get_courses_count(self, obj):
        return obj.courses.count()

    def get_top_courses(self, obj):
        out = []
        seen = set()
        for c in obj.courses.all():
            lbl = (c.degree or c.display_name or "").strip()
            if lbl and lbl.lower() not in seen:
                seen.add(lbl.lower())
                out.append(lbl)
                if len(out) >= 4:
                    break
        return out

    def get_exams(self, obj):
        out = []
        seen = set()
        for ex in obj.entrance_exams.all():
            name = (ex.exam or "").strip()
            if name and name.lower() not in seen:
                seen.add(name.lower())
                out.append(name)
        for c in obj.courses.all():
            for ex in (c.exams_accepted or []):
                name = str(ex).strip()
                if name and name.lower() not in seen:
                    seen.add(name.lower())
                    out.append(name)
        return out[:6]

    def get_short_description(self, obj):
        txt = (obj.description or obj.campus_description or "").strip()
        if len(txt) <= 175:
            return txt
        return txt[:175].rsplit(" ", 1)[0] + "..."

    def get_ranking_badge(self, obj):
        ranks = sorted(obj.rankings.all(), key=lambda r: (r.rank or 9999))
        if not ranks:
            return ""
        r = ranks[0]
        return f"#{r.rank} {r.agency}" + (f" ({r.year})" if r.year else "")

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        req = self.context.get("request")
        logo = rep.get("logo_url") or (instance.logo.url if instance.logo else "")
        cover = rep.get("cover_image_url") or (instance.cover_image.url if instance.cover_image else "")
        rep["logo_url"] = _abs_url(logo, req)
        rep["cover_image_url"] = _abs_url(cover, req)
        return rep


class CollegeDetailSerializer(CollegeListSerializer):
    courses = CollegeCourseSerializer(many=True, read_only=True)
    fees = CourseFeeSerializer(many=True, read_only=True)
    placements = CollegePlacementSerializer(many=True, read_only=True)
    recruiters = CollegeRecruiterSerializer(many=True, read_only=True)
    cutoffs = CollegeCutoffSerializer(many=True, read_only=True)
    rankings = CollegeRankingSerializer(many=True, read_only=True)
    scholarships = CollegeScholarshipSerializer(many=True, read_only=True)
    facilities = CollegeFacilitySerializer(many=True, read_only=True)
    highlights = CollegeHighlightSerializer(many=True, read_only=True)
    contacts = CollegeContactSerializer(many=True, read_only=True)
    important_dates = CollegeImportantDateSerializer(many=True, read_only=True)
    entrance_exams = CollegeEntranceExamSerializer(many=True, read_only=True)
    faqs = CollegeFAQSerializer(many=True, read_only=True)
    social_links = CollegeSocialLinkSerializer(many=True, read_only=True)
    documents = CollegeDocumentSerializer(many=True, read_only=True)
    images = CollegeImageSerializer(many=True, read_only=True)

    class Meta(CollegeListSerializer.Meta):
        fields = "__all__"

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        req = self.context.get("request")
        if isinstance(rep.get("images"), list):
            for im in rep["images"]:
                if im.get("url"):
                    im["url"] = _abs_url(im["url"], req)
        return rep
