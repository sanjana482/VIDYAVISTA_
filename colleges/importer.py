import json
import re
import zipfile
from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify

from .models import (
    College,
    CollegeSource,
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


def _clean_str(val):
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("null", "none", "nan", "n/a"):
        return None
    return s


def _to_int(val):
    if val is None or val == "" or str(val).strip().lower() in ("null", "none", "nan"):
        return None
    if isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return int(val)
    try:
        return int(float(str(val).replace(",", "").strip()))
    except (ValueError, TypeError):
        return None


def _to_decimal(val, max_digits=10, decimal_places=2):
    if val is None or val == "" or str(val).strip().lower() in ("null", "none", "nan"):
        return None
    try:
        d = Decimal(str(val).replace(",", "").strip())
        limit = Decimal(10) ** (max_digits - decimal_places)
        if abs(d) >= limit:
            return None
        return round(d, decimal_places)
    except (InvalidOperation, ValueError, TypeError):
        return None


def _clean_accreditation(raw_list):
    if not raw_list:
        return []
    items = [str(x).strip() for x in raw_list if _clean_str(x)]
    merged = []
    buf = ""
    for item in items:
        if buf:
            buf = f"{buf}, {item}".strip()
            if buf.count("(") <= buf.count(")"):
                merged.append(buf)
                buf = ""
        elif item.count("(") > item.count(")"):
            buf = item
        else:
            merged.append(item)
    if buf:
        merged.append(buf)
    out, seen = [], set()
    for m in merged:
        k = m.lower()
        if k not in seen:
            seen.add(k)
            out.append(m[:120])
    return out


def _split_contacts(val):
    s = _clean_str(val)
    if not s:
        return []
    out, seen = [], set()
    for part in re.split(r"[;\n]+", s):
        p = part.strip()
        if p and p.lower() not in ("null", "none") and p not in seen:
            seen.add(p)
            out.append(p)
    return out


def _infer_sections(data, section_override=""):
    if section_override in ("engineering", "management"):
        raw_secs = [str(s).strip().lower() for s in (data.get("sections") or []) if _clean_str(s)]
        if section_override not in raw_secs:
            raw_secs.append(section_override)
        return raw_secs
    secs = []
    for s in (data.get("sections") or []):
        sl = str(s).strip().lower()
        if sl in ("engineering", "management") and sl not in secs:
            secs.append(sl)
    if not secs:
        text_blob = " ".join([
            str(data.get("name") or ""),
            " ".join(str(x) for x in (data.get("streams") or [])),
            " ".join(str(x) for x in (data.get("specialties") or [])),
        ]).lower()
        if any(k in text_blob for k in ("mba", "pgdm", "management", "business", "iim")):
            secs.append("management")
        if any(k in text_blob for k in ("b.tech", "m.tech", "engineering", "iit", "nit", "technology")) or not secs:
            secs.append("engineering")
    return secs


def import_one_college(data, section_override="", mark_featured=False):
    if not isinstance(data, dict):
        return False, "Invalid object"
    name = _clean_str(data.get("name"))
    if not name:
        return False, "Missing name"

    state = (_clean_str(data.get("state")) or "India")[:100]
    city = (_clean_str(data.get("city")) or "Unknown")[:100]
    raw_slug = _clean_str(data.get("slug"))
    base_slug = (raw_slug or slugify(f"{name}-{city}"))[:460] or "college"
    canonical_key = (_clean_str(data.get("canonical_key")) or slugify(f"{name}-{city}-{state}") or base_slug)[:480]

    existing = College.objects.filter(canonical_key=canonical_key).first()
    if existing:
        slug = existing.slug or base_slug
    else:
        slug = base_slug
        suffix = 1
        while College.objects.filter(slug=slug).exists():
            slug = f"{base_slug[:450]}-{suffix}"
            suffix += 1

    phones_split = _split_contacts(data.get("phone"))
    emails_split = _split_contacts(data.get("email"))
    sections = _infer_sections(data, section_override=section_override)
    streams = [str(s).strip()[:100] for s in (data.get("streams") or []) if _clean_str(s)]
    specialties = [str(s).strip()[:120] for s in (data.get("specialties") or []) if _clean_str(s)]
    accreditation = _clean_accreditation(data.get("accreditation"))
    data_warnings = [str(w).strip() for w in (data.get("data_warnings") or []) if _clean_str(w)]
    scraped_at = parse_datetime(data["scraped_at"]) if _clean_str(data.get("scraped_at")) else None

    defaults = {
        "name": name,
        "popular_name": _clean_str(data.get("popular_name")),
        "slug": slug,
        "country": (_clean_str(data.get("country")) or "India")[:64],
        "state": state,
        "city": city,
        "locality": _clean_str(data.get("locality")),
        "address": _clean_str(data.get("address")),
        "pincode": (_clean_str(data.get("pincode")) or "")[:24] or None,
        "latitude": _to_decimal(data.get("latitude"), 9, 6),
        "longitude": _to_decimal(data.get("longitude"), 9, 6),
        "website": _clean_str(data.get("website")),
        "phone": phones_split[0] if phones_split else None,
        "email": emails_split[0] if emails_split else None,
        "sections": sections,
        "streams": streams,
        "specialties": specialties,
        "institution_type": (_clean_str(data.get("institution_type")) or "")[:120] or None,
        "ownership": (_clean_str(data.get("ownership")) or "")[:80] or None,
        "established_year": _to_int(data.get("established_year")),
        "affiliation": _clean_str(data.get("affiliation")),
        "accreditation": accreditation,
        "description": _clean_str(data.get("description")),
        "campus_description": _clean_str(data.get("campus_description")),
        "logo_url": _clean_str(data.get("logo_url")),
        "cover_image_url": _clean_str(data.get("cover_image_url")),
        "highest_package_lpa": _to_decimal(data.get("highest_package_lpa"), 7, 2),
        "average_package_lpa": _to_decimal(data.get("average_package_lpa"), 7, 2),
        "median_package_lpa": _to_decimal(data.get("median_package_lpa"), 7, 2),
        "placement_percent": _to_decimal(data.get("placement_percent"), 5, 2),
        "data_warnings": data_warnings,
        "scraped_at": scraped_at,
        "status": "published",
    }
    if mark_featured:
        defaults["is_featured"] = True

    college, created = College.objects.update_or_create(
        canonical_key=canonical_key,
        defaults=defaults,
    )

    # Refresh child tables cleanly
    college.sources.all().delete()
    college.courses.all().delete()
    college.fees.all().delete()
    college.placements.all().delete()
    college.recruiters.all().delete()
    college.cutoffs.all().delete()
    college.rankings.all().delete()
    college.scholarships.all().delete()
    college.facilities.all().delete()
    college.highlights.all().delete()
    college.contacts.all().delete()
    college.important_dates.all().delete()
    college.entrance_exams.all().delete()
    college.faqs.all().delete()
    college.social_links.all().delete()
    college.documents.all().delete()
    college.images.all().delete()

    src_objs = []
    for su in (data.get("source_urls") or []):
        s_url = _clean_str(su)
        if s_url:
            src_objs.append(CollegeSource(college=college, source_name="collegedekho.com", source_url=s_url))
    if src_objs:
        CollegeSource.objects.bulk_create(src_objs)

    course_objs = []
    for c in (data.get("courses") or []):
        if isinstance(c, dict) and _clean_str(c.get("degree") or c.get("display_name")):
            course_objs.append(CollegeCourse(
                college=college,
                degree=_clean_str(c.get("degree") or c.get("display_name")) or "Program",
                specialization=_clean_str(c.get("specialization")) or "",
                display_name=_clean_str(c.get("display_name")),
                level=(_clean_str(c.get("level")) or "")[:128] or None,
                stream=(_clean_str(c.get("stream")) or "")[:128] or None,
                duration=(_clean_str(c.get("duration")) or "")[:128] or None,
                seats=_to_int(c.get("seats")),
                eligibility=_clean_str(c.get("eligibility")),
                exams_accepted=[str(e).strip()[:100] for e in (c.get("exams_accepted") or []) if _clean_str(e)],
                fee_min_inr=_to_int(c.get("fee_min_inr")),
                fee_max_inr=_to_int(c.get("fee_max_inr")),
                fee_period=(_clean_str(c.get("fee_period")) or "")[:64] or None,
                fee_raw_text=_clean_str(c.get("fee_raw_text")),
            ))
    if course_objs:
        CollegeCourse.objects.bulk_create(course_objs)

    fee_objs = []
    for f in (data.get("fees") or []):
        if isinstance(f, dict) and _clean_str(f.get("label")):
            fee_objs.append(CourseFee(
                college=college,
                fee_type=(_clean_str(f.get("fee_type")) or "tuition")[:64],
                label=_clean_str(f.get("label")) or "Tuition Fee",
                category=(_clean_str(f.get("category")) or "All")[:255],
                period=(_clean_str(f.get("period")) or "")[:64],
                duration_years=_to_decimal(f.get("duration_years"), 4, 1),
                amount_min_inr=_to_int(f.get("amount_min_inr")),
                amount_max_inr=_to_int(f.get("amount_max_inr")),
                annual_fee_min_inr=_to_int(f.get("annual_fee_min_inr")),
                annual_fee_max_inr=_to_int(f.get("annual_fee_max_inr")),
                total_fee_min_inr=_to_int(f.get("total_fee_min_inr")),
                total_fee_max_inr=_to_int(f.get("total_fee_max_inr")),
                raw_text=_clean_str(f.get("raw_text")),
            ))
    if fee_objs:
        CourseFee.objects.bulk_create(fee_objs)

    pl_objs = []
    for p in (data.get("placements") or []):
        if isinstance(p, dict):
            pl_objs.append(CollegePlacement(
                college=college,
                year=(_clean_str(p.get("year")) or "")[:32],
                course=(_clean_str(p.get("course")) or "Overall")[:120],
                highest_package_lpa=_to_decimal(p.get("highest_package_lpa"), 7, 2),
                average_package_lpa=_to_decimal(p.get("average_package_lpa"), 7, 2),
                median_package_lpa=_to_decimal(p.get("median_package_lpa"), 7, 2),
                placement_percent=_to_decimal(p.get("placement_percent"), 5, 2),
                students_placed=_to_int(p.get("students_placed")),
                recruiters_count=_to_int(p.get("recruiters_count")),
            ))
    if pl_objs:
        CollegePlacement.objects.bulk_create(pl_objs)

    rec_objs = []
    for r in (data.get("recruiters") or []):
        cname = _clean_str(r.get("company_name") if isinstance(r, dict) else r)
        if cname:
            rec_objs.append(CollegeRecruiter(college=college, company_name=cname))
    if rec_objs:
        CollegeRecruiter.objects.bulk_create(rec_objs)

    co_objs = []
    for co in (data.get("cutoffs") or []):
        if isinstance(co, dict) and _clean_str(co.get("exam")):
            co_objs.append(CollegeCutoff(
                college=college,
                exam=(_clean_str(co.get("exam")) or "")[:255],
                year=_to_int(co.get("year")),
                round=(_clean_str(co.get("round")) or "")[:255],
                course=_clean_str(co.get("course")) or "General",
                quota=(_clean_str(co.get("quota")) or "")[:128],
                category=(_clean_str(co.get("category")) or "General")[:255],
                gender=(_clean_str(co.get("gender")) or "Gender-Neutral")[:128],
                opening_rank=_to_decimal(co.get("opening_rank"), 10, 2),
                closing_rank=_to_decimal(co.get("closing_rank"), 10, 2),
                metric_type=(_clean_str(co.get("metric_type")) or "rank")[:64],
                metric_label=_clean_str(co.get("metric_label")),
                source_table=_clean_str(co.get("source_table")),
            ))
    if co_objs:
        CollegeCutoff.objects.bulk_create(co_objs)

    rk_objs = []
    for rk in (data.get("rankings") or []):
        if isinstance(rk, dict) and _clean_str(rk.get("agency")) and _to_int(rk.get("rank")) is not None:
            rk_objs.append(CollegeRanking(
                college=college,
                agency=(_clean_str(rk.get("agency")) or "")[:120],
                year=_to_int(rk.get("year")),
                category=(_clean_str(rk.get("category")) or "")[:120],
                rank=_to_int(rk.get("rank")),
            ))
    if rk_objs:
        CollegeRanking.objects.bulk_create(rk_objs)

    sc_objs = []
    for sc in (data.get("scholarships") or []):
        if isinstance(sc, dict) and _clean_str(sc.get("name")):
            sc_objs.append(CollegeScholarship(
                college=college,
                name=_clean_str(sc.get("name")),
                amount_raw=_clean_str(sc.get("amount_raw")),
                eligibility=_clean_str(sc.get("eligibility")),
                details=_clean_str(sc.get("details")),
            ))
    if sc_objs:
        CollegeScholarship.objects.bulk_create(sc_objs)

    fac_objs = []
    for fa in (data.get("facilities") or []):
        fname = _clean_str(fa.get("facility") if isinstance(fa, dict) else fa)
        fdesc = _clean_str(fa.get("description")) if isinstance(fa, dict) else None
        if fname:
            fac_objs.append(CollegeFacility(college=college, facility=fname, description=fdesc))
    if fac_objs:
        CollegeFacility.objects.bulk_create(fac_objs)

    hi_objs = []
    for hi in (data.get("highlights") or []):
        if isinstance(hi, dict) and _clean_str(hi.get("label")) and _clean_str(hi.get("value")):
            hi_objs.append(CollegeHighlight(college=college, label=_clean_str(hi.get("label")), value=_clean_str(hi.get("value"))))
    if hi_objs:
        CollegeHighlight.objects.bulk_create(hi_objs)

    ct_objs = []
    for ct in (data.get("contacts") or []):
        if isinstance(ct, dict) and _clean_str(ct.get("value")):
            ct_objs.append(CollegeContact(
                college=college,
                type=(_clean_str(ct.get("type")) or "phone")[:32],
                value=_clean_str(ct.get("value")),
                role=(_clean_str(ct.get("role")) or "general")[:64],
                source=_clean_str(ct.get("source")),
            ))
    if ct_objs:
        CollegeContact.objects.bulk_create(ct_objs)

    dt_objs = []
    for dt in (data.get("important_dates") or []):
        if isinstance(dt, dict) and _clean_str(dt.get("event")) and _clean_str(dt.get("date_text")):
            dt_objs.append(CollegeImportantDate(
                college=college,
                date_type=(_clean_str(dt.get("date_type")) or "")[:64] or None,
                event=_clean_str(dt.get("event")),
                date_text=_clean_str(dt.get("date_text")),
                year=_to_int(dt.get("year")),
                course=_clean_str(dt.get("course")),
                exam=(_clean_str(dt.get("exam")) or "")[:120] or None,
                status=(_clean_str(dt.get("status")) or "")[:64] or None,
                heading=_clean_str(dt.get("heading")),
            ))
    if dt_objs:
        CollegeImportantDate.objects.bulk_create(dt_objs)

    ex_objs = []
    seen_exams = set()
    for ex in (data.get("entrance_exams") or []):
        if isinstance(ex, dict) and _clean_str(ex.get("exam")):
            en = _clean_str(ex.get("exam"))[:120]
            if en.lower() not in seen_exams:
                seen_exams.add(en.lower())
                ex_objs.append(CollegeEntranceExam(
                    college=college,
                    exam=en,
                    event=_clean_str(ex.get("event")),
                    date_text=_clean_str(ex.get("date_text")),
                ))
    if ex_objs:
        CollegeEntranceExam.objects.bulk_create(ex_objs)

    faq_objs = []
    for fq in (data.get("faqs") or []):
        if isinstance(fq, dict) and _clean_str(fq.get("question")) and _clean_str(fq.get("answer")):
            faq_objs.append(CollegeFAQ(college=college, question=_clean_str(fq.get("question")), answer=_clean_str(fq.get("answer"))))
    if faq_objs:
        CollegeFAQ.objects.bulk_create(faq_objs)

    sl_objs = []
    for sl in (data.get("social_links") or []):
        if isinstance(sl, dict) and _clean_str(sl.get("url")):
            sl_objs.append(CollegeSocialLink(
                college=college,
                platform=(_clean_str(sl.get("platform")) or "link")[:64],
                url=_clean_str(sl.get("url")),
            ))
    if sl_objs:
        CollegeSocialLink.objects.bulk_create(sl_objs)

    doc_objs = []
    for doc in (data.get("documents") or []):
        if isinstance(doc, dict) and _clean_str(doc.get("url")):
            doc_objs.append(CollegeDocument(
                college=college,
                title=_clean_str(doc.get("title")),
                doc_type=(_clean_str(doc.get("doc_type")) or "")[:64] or None,
                url=_clean_str(doc.get("url")),
            ))
    if doc_objs:
        CollegeDocument.objects.bulk_create(doc_objs)

    img_objs = []
    for im in (data.get("images") or []):
        if isinstance(im, dict) and _clean_str(im.get("url")):
            img_objs.append(CollegeImage(
                college=college,
                kind=(_clean_str(im.get("kind")) or "campus")[:64],
                caption=_clean_str(im.get("caption")),
                url=_clean_str(im.get("url")),
            ))
    if img_objs:
        CollegeImage.objects.bulk_create(img_objs)

    return True, ("created" if created else "updated")


def import_colleges_clean_records(records, section_override="", mark_featured=False, batch_size=50):
    if not isinstance(records, list):
        records = [records]
    imported = 0
    created_count = 0
    updated_count = 0
    skipped = 0
    errors = []

    for start in range(0, len(records), batch_size):
        batch = records[start:start + batch_size]
        with transaction.atomic():
            for idx, item in enumerate(batch):
                try:
                    ok, msg = import_one_college(item, section_override=section_override, mark_featured=mark_featured)
                    if ok:
                        imported += 1
                        if msg == "created":
                            created_count += 1
                        else:
                            updated_count += 1
                    else:
                        skipped += 1
                except Exception as exc:
                    skipped += 1
                    if len(errors) < 20:
                        nm = item.get("name") if isinstance(item, dict) else "?"
                        errors.append(f"row {start + idx} ({nm}): {exc}")

    return {
        "total": len(records),
        "imported": imported,
        "created": created_count,
        "updated": updated_count,
        "skipped": skipped,
        "errors": errors,
    }


def extract_json_records_from_file(path):
    if str(path).lower().endswith(".zip"):
        with zipfile.ZipFile(path) as zf:
            jname = next(n for n in zf.namelist() if n.lower().endswith(".json"))
            raw = zf.read(jname).decode("utf-8")
    else:
        with open(path, "r", encoding="utf-8") as f:
            raw = f.read()
    payload = json.loads(raw)
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        return payload.get("colleges") or payload.get("data") or payload.get("rows") or [payload]
    return []
