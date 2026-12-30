import math
from collections import Counter
from django.db.models import F, Q
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import College, CollegeCategorySettings, CollegeCourse, CollegeEntranceExam
from .serializers import CollegeDetailSerializer, CollegeListSerializer


def _csv(val):
    return [x.strip() for x in (val or "").split(",") if x.strip()]


def _to_int(val, default=0):
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def _filter_by_section(qs, section):
    sec = (section or "").strip().lower()
    if sec in ("engineering", "eng", "e", "engineering colleges"):
        return qs.filter(Q(sections__icontains="engineering") | Q(streams__icontains="Engineering"))
    if sec in ("management", "mgmt", "m", "management colleges", "mba", "pgdm"):
        return qs.filter(Q(sections__icontains="management") | Q(streams__icontains="Management"))
    return qs


def _colleges_queryset(params):
    qs = (
        College.objects.filter(status="published")
        .annotate(
            effective_rating_val=Coalesce("manual_rating", "rating"),
            effective_views_val=F("view_count") + F("extra_views"),
        )
        .prefetch_related("courses", "fees", "entrance_exams", "rankings", "placements")
    )

    sec = params.get("section") or params.get("category") or ""
    if sec:
        qs = _filter_by_section(qs, sec)

    q = (params.get("q") or "").strip()
    if q:
        qs = qs.filter(
            Q(name__icontains=q)
            | Q(popular_name__icontains=q)
            | Q(city__icontains=q)
            | Q(state__icontains=q)
            | Q(locality__icontains=q)
            | Q(affiliation__icontains=q)
            | Q(institution_type__icontains=q)
            | Q(courses__degree__icontains=q)
            | Q(courses__specialization__icontains=q)
        ).distinct()

    states = _csv(params.get("state"))
    if states:
        q_st = Q()
        for st in states:
            if st.lower() not in ("all", "india", "all india"):
                q_st |= Q(state__iexact=st)
        if q_st:
            qs = qs.filter(q_st)

    cities = _csv(params.get("city"))
    if cities:
        q_ct = Q()
        for ct in cities:
            q_ct |= Q(city__iexact=ct) | Q(city__istartswith=f"{ct} (")
        if q_ct:
            qs = qs.filter(q_ct)

    ownerships = _csv(params.get("ownership"))
    if ownerships:
        q_own = Q()
        for ov in ownerships:
            ol = ov.lower()
            if "gov" in ol or "public" in ol:
                q_own |= Q(ownership__icontains="gov") | Q(ownership__icontains="public")
            else:
                q_own |= Q(ownership__icontains=ov)
        qs = qs.filter(q_own)

    inst_types = _csv(params.get("institution_type") or params.get("instituteType"))
    if inst_types:
        q_it = Q()
        for it in inst_types:
            q_it |= Q(institution_type__icontains=it)
        qs = qs.filter(q_it)

    exams = _csv(params.get("exam"))
    if exams:
        q_ex = Q()
        for ex in exams:
            q_ex |= Q(entrance_exams__exam__icontains=ex) | Q(courses__exams_accepted__icontains=ex)
        qs = qs.filter(q_ex).distinct()

    courses = _csv(params.get("course") or params.get("branch"))
    if courses:
        q_cr = Q()
        for cr in courses:
            q_cr |= (
                Q(courses__degree__icontains=cr)
                | Q(courses__specialization__icontains=cr)
                | Q(specialties__icontains=cr)
            )
        qs = qs.filter(q_cr).distinct()

    accs = _csv(params.get("accreditation"))
    if accs:
        q_ac = Q()
        for ac in accs:
            q_ac |= Q(accreditation__icontains=ac)
        qs = qs.filter(q_ac)

    min_ctc = params.get("minCtc")
    if min_ctc:
        try:
            qs = qs.filter(average_package_lpa__gte=float(min_ctc))
        except ValueError:
            pass

    min_rating = params.get("minRating")
    if min_rating:
        try:
            qs = qs.filter(effective_rating_val__gte=float(min_rating))
        except ValueError:
            pass

    if str(params.get("featured", "")).lower() in ("1", "true", "yes"):
        qs = qs.filter(is_featured=True)
    if str(params.get("recommended", "")).lower() in ("1", "true", "yes"):
        qs = qs.filter(is_recommended=True)
    if str(params.get("topRated", "")).lower() in ("1", "true", "yes"):
        qs = qs.filter(top_rated=True)

    sort = (params.get("sort") or "recommended").strip().lower()
    if sort == "rating":
        qs = qs.order_by("-effective_rating_val", "-extra_reviews", "-effective_views_val", "name")
    elif sort in ("views", "popular"):
        qs = qs.order_by("-effective_views_val", "-effective_rating_val", "name")
    elif sort in ("package", "placement"):
        qs = qs.order_by(
            F("average_package_lpa").desc(nulls_last=True),
            F("highest_package_lpa").desc(nulls_last=True),
            "-effective_rating_val",
            "name",
        )
    elif sort == "name":
        qs = qs.order_by("name")
    else:
        qs = qs.order_by(
            "-is_featured",
            "-top_rated",
            "-is_verified",
            "-effective_rating_val",
            F("average_package_lpa").desc(nulls_last=True),
            "name",
        )

    return qs


class CollegeListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        p = request.query_params
        qs = _colleges_queryset(p)
        min_fee = _to_int(p.get("minFee"), 0)
        max_fee = _to_int(p.get("maxFee"), 0)
        sort = (p.get("sort") or "recommended").strip().lower()
        limit = min(max(_to_int(p.get("limit") or p.get("page_size"), 20), 1), 500)
        page = max(_to_int(p.get("page"), 1), 1)

        if min_fee or max_fee or sort in ("fee-low", "fee-high"):
            all_objs = list(qs)
            ser = CollegeListSerializer(all_objs, many=True, context={"request": request})
            rows = ser.data
            if min_fee:
                rows = [r for r in rows if (r.get("min_fee_inr") or 0) >= min_fee]
            if max_fee:
                rows = [r for r in rows if (r.get("min_fee_inr") or 0) > 0 and (r.get("min_fee_inr") or 0) <= max_fee]
            if sort == "fee-low":
                rows.sort(key=lambda r: (r.get("min_fee_inr") or 10**12, r.get("name") or ""))
            elif sort == "fee-high":
                rows.sort(key=lambda r: (-(r.get("min_fee_inr") or 0), r.get("name") or ""))
            total = len(rows)
            pages = max(1, math.ceil(total / limit))
            start = (page - 1) * limit
            return Response(
                {
                    "data": rows[start : start + limit],
                    "meta": {"total": total, "page": page, "limit": limit, "pages": pages},
                }
            )

        total = qs.count()
        pages = max(1, math.ceil(total / limit))
        start = (page - 1) * limit
        batch = qs[start : start + limit]
        data = CollegeListSerializer(batch, many=True, context={"request": request}).data
        return Response(
            {
                "data": data,
                "meta": {"total": total, "page": page, "limit": limit, "pages": pages},
            }
        )


class CollegeDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, id_or_slug):
        ident = str(id_or_slug).strip()
        qs = College.objects.filter(status="published").prefetch_related(
            "courses",
            "fees",
            "placements",
            "recruiters",
            "cutoffs",
            "rankings",
            "scholarships",
            "facilities",
            "highlights",
            "contacts",
            "important_dates",
            "entrance_exams",
            "faqs",
            "social_links",
            "documents",
            "images",
        )
        if ident.isdigit():
            college = get_object_or_404(qs, pk=int(ident))
        else:
            college = qs.filter(slug=ident).first()
            if college is None:
                from django.utils.text import slugify as _dj_slugify
                norm = _dj_slugify(str(ident or '').replace('&', ' and '))
                parts = [p for p in norm.split('-') if p]
                for take in (3, 2, 1):
                    if len(parts) >= take:
                        prefix = '-'.join(parts[:take])
                        for cand in qs.filter(slug__istartswith=prefix)[:40]:
                            c_slug = _dj_slugify((cand.slug or '').replace('&', ' and '))
                            if c_slug and (norm == c_slug or norm.startswith(f'{c_slug}-')):
                                st_slug = _dj_slugify((cand.state or '').replace('&', ' and '))
                                if not st_slug or norm.endswith(f'-{st_slug}'):
                                    college = cand
                                    break
                        if college is not None:
                            break
            if college is None:
                from django.http import Http404
                raise Http404('College not found')
        data = CollegeDetailSerializer(college, context={"request": request}).data
        sec = (college.sections or ["engineering"])[0]
        similar_qs = (
            _filter_by_section(
                College.objects.filter(status="published").exclude(pk=college.pk),
                sec,
            )
            .filter(state__iexact=college.state)
            .order_by("-is_verified", "-rating")[:4]
        )
        data["similar_colleges"] = CollegeListSerializer(similar_qs, many=True, context={"request": request}).data
        return Response(data)


class CollegeViewTrackView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, id_or_slug):
        ident = str(id_or_slug).strip()
        qs = College.objects.filter(status="published")
        college = get_object_or_404(qs, pk=int(ident)) if ident.isdigit() else get_object_or_404(qs, slug=ident)
        College.objects.filter(pk=college.pk).update(view_count=F("view_count") + 1)
        college.refresh_from_db(fields=["view_count", "extra_views"])
        return Response({"views": college.effective_views})


ENG_ONLY_EXAMS = {
    "JEE MAIN", "JEE ADVANCED", "JEE", "GATE", "AP EAMCET", "AP EAPCET", "EAMCET",
    "TS EAMCET", "BITSAT", "VITEEE", "SRMJEEE", "WBJEE", "KCET", "COMEDK",
    "MHT CET", "KEAM", "NEET", "NATA", "CUSAT CAT", "AP ECET", "ECET", "AP PGECET", "PGECET",
}
MGMT_ONLY_EXAMS = {
    "CAT", "MAT", "XAT", "CMAT", "ATMA", "SNAP", "NMAT", "GMAT",
    "AP ICET", "APICET", "TS ICET", "ICET", "IIFT", "MICAT", "KMAT", "TANCET MBA", "MAH MBA CET",
}


def _exam_allowed_for_section(exam_name: str, sec: str) -> bool:
    u = exam_name.strip().upper()
    if not u:
        return False
    if sec in ("engineering", "eng", "e", "engineering colleges"):
        if u in MGMT_ONLY_EXAMS or "ICET" in u or "MBA" in u or "PGDM" in u:
            return False
    elif sec in ("management", "mgmt", "m", "management colleges", "mba", "pgdm"):
        if u in ENG_ONLY_EXAMS or "EAMCET" in u or "EAPCET" in u or "JEE" in u or "GATE" in u or "ECET" in u or "PGECET" in u:
            return False
    return True


class CollegeFacetsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        base = College.objects.filter(status="published")
        eng_count = _filter_by_section(base, "engineering").count()
        mgmt_count = _filter_by_section(base, "management").count()
        sec = (request.query_params.get("section") or "").strip().lower()
        qs = _filter_by_section(base, sec) if sec else base

        state_counts = Counter()
        ownership_counts = Counter()
        type_counts = Counter()
        for row in qs.values("state", "ownership", "institution_type"):
            if row["state"]:
                state_counts[row["state"]] += 1
            if row["ownership"]:
                ownership_counts[row["ownership"]] += 1
            if row["institution_type"]:
                type_counts[row["institution_type"]] += 1

        # Cascade cities strictly to selected state(s) when provided
        states_param = [s for s in _csv(request.query_params.get("state")) if s.lower() not in ("all", "india", "all india")]
        city_qs = qs
        if states_param:
            q_st = Q()
            for st in states_param:
                q_st |= Q(state__iexact=st)
            city_qs = qs.filter(q_st)

        city_counts = Counter()
        for row in city_qs.values("city"):
            if row["city"]:
                city_counts[row["city"]] += 1

        # Gather category-appropriate entrance exams (from both EntranceExam and Course.exams_accepted)
        exam_seen_per_college = {}
        for cid, ex_name in CollegeEntranceExam.objects.filter(college__in=qs).values_list("college_id", "exam"):
            if not ex_name:
                continue
            cleaned = ex_name.strip()
            if not _exam_allowed_for_section(cleaned, sec):
                continue
            exam_seen_per_college.setdefault(cleaned.upper(), [cleaned, set()])[1].add(cid)

        for cid, exams_arr in CollegeCourse.objects.filter(college__in=qs).values_list("college_id", "exams_accepted"):
            if not isinstance(exams_arr, list):
                continue
            for raw_ex in exams_arr:
                cleaned = str(raw_ex or "").strip()
                if not cleaned or not _exam_allowed_for_section(cleaned, sec):
                    continue
                exam_seen_per_college.setdefault(cleaned.upper(), [cleaned, set()])[1].add(cid)

        exam_facets = sorted(
            [{"name": label, "count": len(cids)} for _, (label, cids) in exam_seen_per_college.items()],
            key=lambda x: (-x["count"], x["name"]),
        )[:25]

        return Response(
            {
                "counts": {
                    "total": base.count(),
                    "engineering": eng_count,
                    "management": mgmt_count,
                },
                "states": [{"name": k, "count": v} for k, v in state_counts.most_common(60)],
                "cities": [{"name": k, "count": v} for k, v in city_counts.most_common(120)],
                "ownerships": [{"name": k, "count": v} for k, v in ownership_counts.most_common(12)],
                "institutionTypes": [{"name": k, "count": v} for k, v in type_counts.most_common(20)],
                "exams": exam_facets,
            }
        )


class CollegeSitemapView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        rows = list(College.objects.filter(status="published").values("slug", "updated_at", "sections"))
        return Response({"colleges": rows})


class CategoryConfigView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        cfg = CollegeCategorySettings.get_solo()
        base = College.objects.filter(status="published")
        return Response(
            {
                "ok": True,
                "playSchoolEnabled": bool(cfg.play_school_enabled),
                "boardingEnabled": bool(cfg.boarding_enabled),
                "dayEnabled": bool(cfg.day_enabled),
                "engineeringEnabled": bool(cfg.engineering_enabled),
                "managementEnabled": bool(cfg.management_enabled),
                "engineeringTitle": cfg.engineering_title,
                "engineeringBadge": cfg.engineering_badge,
                "engineeringSubtitle": cfg.engineering_subtitle,
                "managementTitle": cfg.management_title,
                "managementBadge": cfg.management_badge,
                "managementSubtitle": cfg.management_subtitle,
                "counts": {
                    "engineering": _filter_by_section(base, "engineering").count(),
                    "management": _filter_by_section(base, "management").count(),
                },
            }
        )
