"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { API_URL } from "../lib/api";
import {
  collegePath,
  formatCollegeFee,
  formatInrCompact,
  type CollegeDetail,
} from "../lib/collegesApi";
import { buildCollegeFaqs } from "../lib/collegeFaqs";
import { useSiteSettings } from "../lib/useSiteSettings";
import PhotoGallery from "./profile/PhotoGallery";
import Icon from "./Icon";
import ListingHelplineBar from "./ListingHelplineBar";

type Props = {
  college: CollegeDetail;
};

export default function CollegeProfileClient({ college }: Props) {
  const { basicSettings, profile: siteProfile } = useSiteSettings();
  const [cutoffExam, setCutoffExam] = useState("All");
  const [parentName, setParentName] = useState("");
  const [mobile, setMobile] = useState("");
  const [courseInterest, setCourseInterest] = useState("");
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [views, setViews] = useState(college.effective_views || 0);

  const primarySec = (college.sections || [])[0] === "management" ? "Management" : "Engineering";
  const locText = [college.city, college.state].filter(Boolean).join(", ");

  const helplinePhone =
    (primarySec === "Management"
      ? basicSettings?.managementPhone
      : basicSettings?.engineeringPhone) ||
    basicSettings?.listingCallNumber ||
    "+91 88289 12891";
  const helplineHref = helplinePhone.replace(/[^+\d]/g, "");
  const waDigits = (basicSettings?.listingWhatsappNumber || "918828912891").replace(/\D/g, "");

  useEffect(() => {
    const base = API_URL.replace(/\/$/, "");
    fetch(`${base}/colleges/${encodeURIComponent(college.slug)}/view/`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.views) setViews(d.views);
      })
      .catch(() => {});
  }, [college.slug]);

  const cutoffExams = useMemo(() => {
    const set = new Set<string>();
    (college.cutoffs || []).forEach((c) => c.exam && set.add(c.exam));
    return ["All", ...Array.from(set)];
  }, [college.cutoffs]);

  const visibleCutoffs = useMemo(() => {
    const all = college.cutoffs || [];
    if (cutoffExam === "All") return all.slice(0, 30);
    return all.filter((c) => c.exam === cutoffExam).slice(0, 30);
  }, [college.cutoffs, cutoffExam]);

  const effectiveFaqs = useMemo(() => buildCollegeFaqs(college), [college]);

  const galleryImages = useMemo(() => {
    const urls = [
      college.cover_image_url,
      ...(college.images || []).map((img) => img.url),
    ].filter((u): u is string => Boolean(u && u.trim()));
    return Array.from(new Set(urls));
  }, [college.cover_image_url, college.images]);

  const feeRangeText = useMemo(() => {
    if (college.min_fee_inr && college.max_fee_inr && college.max_fee_inr > college.min_fee_inr) {
      return `${formatInrCompact(college.min_fee_inr)} - ${formatInrCompact(college.max_fee_inr)}`;
    }
    if (college.min_fee_inr) return formatInrCompact(college.min_fee_inr);
    return "On Request";
  }, [college.min_fee_inr, college.max_fee_inr]);

  const stats = [
    { label: "Category", value: `${primarySec} College` },
    college.ownership ? { label: "Ownership", value: college.ownership } : null,
    college.established_year ? { label: "Established", value: String(college.established_year) } : null,
    college.affiliation ? { label: "Affiliation", value: college.affiliation } : null,
    { label: "Annual fee", value: feeRangeText },
    college.average_package_lpa ? { label: "Avg package", value: `₹${college.average_package_lpa} LPA` } : null,
    college.highest_package_lpa ? { label: "Highest package", value: `₹${college.highest_package_lpa} LPA` } : null,
    (college.courses_count || college.courses?.length)
      ? { label: "Programs", value: `${college.courses_count || college.courses?.length} Courses` }
      : null,
  ].filter((x): x is { label: string; value: string } => Boolean(x));

  async function submitEnquiry(e: FormEvent) {
    e.preventDefault();
    setErrMsg("");
    setSentMsg("");
    if (!parentName.trim() || mobile.replace(/\D/g, "").length < 10) {
      setErrMsg("Please enter your name and valid 10-digit mobile number.");
      return;
    }
    setSending(true);
    try {
      const base = API_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: college.name,
          parentName: parentName.trim(),
          mobile: mobile.trim(),
          city: college.city || "",
          className: courseInterest.trim() || primarySec,
          note: `College Enquiry (${primarySec}) — ${college.slug}`,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSentMsg("Enquiry submitted! Our counsellor will call you shortly.");
      setParentName("");
      setMobile("");
      setCourseInterest("");
    } catch {
      setErrMsg("Could not submit right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const navTabs: Array<[string, string]> = [
    ["#about", "About"],
    ["#courses", "Courses & Fees"],
    ...(college.cutoffs && college.cutoffs.length > 0 ? [["#cutoffs", "Cutoffs"] as [string, string]] : []),
    ["#placements", "Placements"],
    ...(college.facilities && college.facilities.length > 0 ? [["#facilities", "Facilities"] as [string, string]] : []),
    ["#contact", "Contact"],
    ...(galleryImages.length > 0 ? [["#photos", "Photos"] as [string, string]] : []),
    ["#faqs", "FAQs"],
  ];

  const mapsQuery = encodeURIComponent(
    [college.name, college.address, college.locality, college.city, college.state].filter(Boolean).join(", ")
  );

  return (
    <main className="min-h-screen bg-white pb-20 lg:pb-0">
      {/* Hero — aligned with SchoolProfileView / ProfileHero */}
      <section className="relative overflow-hidden border-b border-[#E1E7EE] bg-gradient-to-br from-[#F3F9FD] via-white to-[#FDF2F7]">
        <div className="mx-auto max-w-[1720px] px-4 py-8 sm:px-6 lg:px-8 xl:px-12">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#5C6A7B]">
            <Link href="/" className="hover:text-[#0A5C91]">Home</Link>
            <span className="mx-2">/</span>
            <Link href={`/schools?type=${primarySec}`} className="hover:text-[#0A5C91]">
              {primarySec} Colleges
            </Link>
            <span className="mx-2">/</span>
            <span className="text-[#0B2A47]">{college.name}</span>
          </nav>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_420px] lg:items-center">
            <div>
              <div className="flex flex-wrap items-start gap-4">
                {college.logo_url && (
                  <img
                    src={college.logo_url}
                    alt={`${college.name} logo`}
                    className="h-16 w-16 shrink-0 rounded-2xl border border-[#E1E7EE] bg-white object-contain p-1.5 shadow-sm sm:h-20 sm:w-20"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2 text-[11px] font-extrabold uppercase tracking-wider">
                    <span className="rounded-full bg-[#EC0E58] px-3 py-1 text-white">{primarySec}</span>
                    {college.ownership && (
                      <span className="rounded-full bg-[#E1F1FA] px-3 py-1 text-[#0A5C91]">{college.ownership}</span>
                    )}
                    {college.is_verified && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 border border-emerald-200">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">
                    {college.name}
                  </h1>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#4E5A68]">
                    <span>{[college.locality, college.city, college.state].filter(Boolean).join(", ")}</span>
                    {college.affiliation && <span>• Affiliated to {college.affiliation}</span>}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2A47] px-3.5 py-2 text-sm font-extrabold text-white">
                  ★ {Number(college.effective_rating || 4.4).toFixed(1)}
                  {Number(college.effective_reviews_count || 0) > 0 && (
                    <span className="text-xs font-semibold text-white/80">
                      ({Number(college.effective_reviews_count).toLocaleString("en-IN")} reviews)
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8F3] bg-white px-3.5 py-2 text-xs font-bold text-[#0A5C91]">
                  👁 {views.toLocaleString("en-IN")} views
                </span>
                <a
                  href={`tel:${helplineHref}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#9ED8F5] bg-[#EAF6FD] px-4 py-2 text-xs font-extrabold text-[#0A5C91] hover:bg-[#D7EEFA]"
                >
                  <Icon name="phone" className="h-3.5 w-3.5" /> Call Helpline: {helplinePhone}
                </a>
                <a
                  href="#enquiry-sidebar"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC0E58] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#C8104F]"
                >
                  Enquire Now →
                </a>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.slice(0, 8).map((st) => (
                  <div key={st.label} className="rounded-2xl border border-[#E1E7EE] bg-white px-4 py-3 shadow-xs">
                    <div className="text-[11px] font-semibold text-[#707E8F]">{st.label}</div>
                    <div className="mt-0.5 truncate text-sm font-extrabold text-[#0B2A47]">{st.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#E1E7EE] bg-[#E1F1FA] shadow-lg aspect-[16/10]">
              {college.cover_image_url ? (
                <img
                  src={college.cover_image_url}
                  alt={`${college.name} campus`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A5C91] to-[#0795DC] p-6 text-center text-white">
                  <div>
                    <div className="text-lg font-extrabold">{college.name}</div>
                    <div className="mt-1 text-xs text-white/80">{locText}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Tabs */}
      <div className="sticky top-0 z-30 border-b border-[#E1E7EE] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1720px] gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8 xl:px-12">
          {navTabs.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 rounded-full border border-[#E1E7EE] bg-[#F8FBFE] px-4 py-1.5 text-xs font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC]"
            >
              {label}
            </a>
          ))}
        </div>
      </div>

      {/* Main 2-column body matching SchoolProfileView */}
      <div className="mx-auto grid max-w-[1720px] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] lg:px-8 xl:px-12">
        <div className="min-w-0">
          {/* About */}
          <section id="about" className="scroll-mt-40 py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.aboutHeadingPrefix || "About"} {college.name}
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[#4E5A68] sm:text-base">
              {college.description ||
                college.short_description ||
                `${college.name} is a premier ${primarySec.toLowerCase()} institution located in ${locText}.`}
            </p>
            {(college.highlights || []).length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {college.highlights!.map((h) => (
                  <li key={h.id} className="flex gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] px-4 py-4 text-sm text-[#4E5A68]">
                    <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />
                    <span>
                      <strong className="text-[#0B2A47]">{h.label}:</strong> {h.value}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Courses & Fees */}
          <section id="courses" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Courses &amp; Fee Structure
            </h2>
            {(college.courses || []).length > 0 ? (
              <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E1E7EE]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F6FAFD] text-xs font-extrabold uppercase text-[#5C6A7B]">
                    <tr>
                      <th className="px-4 py-3">Course / Specialization</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Annual / Total Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E7EE]">
                    {college.courses!.map((c) => (
                      <tr key={c.id} className="hover:bg-[#FAFCFE]">
                        <td className="px-4 py-3 font-bold text-[#0B2A47]">
                          {c.display_name || c.degree}
                          {c.eligibility && <div className="text-xs font-normal text-[#5C6A7B]">{c.eligibility}</div>}
                        </td>
                        <td className="px-4 py-3 text-[#4E5A68]">{c.duration || "—"}</td>
                        <td className="px-4 py-3 text-[#4E5A68]">{c.seats || "—"}</td>
                        <td className="px-4 py-3 font-extrabold text-[#0A5C91]">
                          {c.fee_min_inr ? formatCollegeFee(c.fee_min_inr, c.fee_max_inr) : c.fee_raw_text || "On Request"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#5C6A7B]">
                Course-wise fee details are available on request. Enquire using the form to get the 2027-28 brochure.
              </p>
            )}
          </section>

          {/* Cutoffs */}
          {college.cutoffs && college.cutoffs.length > 0 && (
            <section id="cutoffs" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                  Entrance Cutoffs &amp; Ranks
                </h2>
                <div className="flex flex-wrap gap-2">
                  {cutoffExams.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setCutoffExam(ex)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        cutoffExam === ex
                          ? "bg-[#0A5C91] text-white"
                          : "border border-[#E1E7EE] bg-white text-[#4E5A68] hover:border-[#0795DC]"
                      }`}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E1E7EE]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F6FAFD] text-xs font-extrabold uppercase text-[#5C6A7B]">
                    <tr>
                      <th className="px-4 py-3">Exam</th>
                      <th className="px-4 py-3">Course</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Closing Rank / Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E7EE]">
                    {visibleCutoffs.map((ct) => (
                      <tr key={ct.id}>
                        <td className="px-4 py-3 font-bold text-[#0B2A47]">{ct.exam}</td>
                        <td className="px-4 py-3 text-[#4E5A68]">{ct.course}</td>
                        <td className="px-4 py-3 text-[#4E5A68]">{ct.category || "General"}</td>
                        <td className="px-4 py-3 font-extrabold text-[#EC0E58]">{ct.closing_rank ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Placements */}
          <section id="placements" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Placements &amp; Top Recruiters
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                <div className="text-xs font-semibold text-[#5C6A7B]">Highest Package</div>
                <div className="mt-1 text-xl font-extrabold text-[#0B2A47]">
                  {college.highest_package_lpa ? `₹${college.highest_package_lpa} LPA` : "On Request"}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                <div className="text-xs font-semibold text-[#5C6A7B]">Average Package</div>
                <div className="mt-1 text-xl font-extrabold text-[#0A5C91]">
                  {college.average_package_lpa ? `₹${college.average_package_lpa} LPA` : "On Request"}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                <div className="text-xs font-semibold text-[#5C6A7B]">Median Package</div>
                <div className="mt-1 text-xl font-extrabold text-[#0B2A47]">
                  {college.median_package_lpa ? `₹${college.median_package_lpa} LPA` : "—"}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                <div className="text-xs font-semibold text-[#5C6A7B]">Placement Rate</div>
                <div className="mt-1 text-xl font-extrabold text-[#EC0E58]">
                  {college.placement_percent ? `${college.placement_percent}%` : "—"}
                </div>
              </div>
            </div>
            {(college.recruiters || []).length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#5C6A7B]">Top Recruiters</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {college.recruiters!.map((rec) => (
                    <span
                      key={rec.id}
                      className="rounded-full border border-[#DCE8F3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0B2A47]"
                    >
                      {rec.company_name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Facilities — matching SchoolProfileView */}
          {college.facilities && college.facilities.length > 0 && (
            <section id="facilities" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                {siteProfile?.facilitiesHeading || "Campus Facilities"}
              </h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {college.facilities.map((f) => (
                  <div key={f.id} className="flex items-start gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                    <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />
                    <div>
                      <div className="text-sm font-extrabold text-[#0B2A47]">{f.facility}</div>
                      {f.description && <div className="mt-0.5 text-xs text-[#5C6A7B]">{f.description}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Contact & Location — matching SchoolProfileView */}
          <section id="contact" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.contactHeading || "Contact & Location"}
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]">Campus Address</p>
                <p className="mt-2 text-sm font-semibold text-[#0B2A47]">
                  {[college.address, college.locality, college.city, college.state, college.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0795DC] hover:underline"
                >
                  Open in Google Maps →
                </a>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]">
                  {primarySec} Admission Helpline
                </p>
                <p className="mt-2 text-lg font-extrabold text-[#0B2A47]">{helplinePhone}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`tel:${helplineHref}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A5C91] px-4 py-2 text-xs font-bold text-white hover:bg-[#084A74]"
                  >
                    <Icon name="phone" className="h-3.5 w-3.5" /> Call Now
                  </a>
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                    >
                      💬 WhatsApp
                    </a>
                  )}
                </div>
                {college.website && (
                  <p className="mt-3 text-xs text-[#5C6A7B]">
                    Website:{" "}
                    <a
                      href={college.website.startsWith("http") ? college.website : `https://${college.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#0A5C91] hover:underline"
                    >
                      {college.website}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Photos — matching SchoolProfileView PhotoGallery */}
          {galleryImages.length > 0 && (
            <section id="photos" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                {siteProfile?.photosHeading || "Campus Photos"}
              </h2>
              <PhotoGallery images={galleryImages} name={college.name} />
            </section>
          )}

          {/* FAQs (10+ guaranteed) */}
          <section id="faqs" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.faqsHeadingPrefix || "FAQs about"} {college.name}
            </h2>
            <div className="space-y-3">
              {effectiveFaqs.map((f, idx) => (
                <div key={f.id} className="overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold text-[#0B2A47] hover:bg-[#F8FBFE]"
                  >
                    <span>{f.question}</span>
                    <span className="shrink-0 text-lg text-[#0A5C91]">{openFaq === idx ? "−" : "+"}</span>
                  </button>
                  {openFaq === idx && (
                    <div className="border-t border-[#E1E7EE] bg-[#F8FBFE] px-5 py-4 text-sm leading-relaxed text-[#4E5A68]">
                      {f.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Enquiry Sidebar — matching EnquirySidebar.tsx */}
        <div id="enquiry-sidebar" className="pb-10 pt-10 lg:pb-0">
          <aside className="lg:sticky lg:top-[160px] lg:self-start">
            <div className="rounded-3xl border border-[#E1E7EE] bg-white p-6 shadow-xl shadow-[#0B2A47]/5">
              <h2 className="text-xl font-extrabold text-[#0B2A47]">Interested in this college?</h2>
              <p className="mt-2 text-sm text-[#5C6A7B]">Get free guidance from an admission counsellor.</p>

              <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#E1F1FA] to-[#FDE8EF] px-5 py-4">
                <p className="text-xs text-[#4E5A68]">Annual fee range</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B2A47]">{feeRangeText}</p>
              </div>

              <a
                href="#college-callback-form"
                className="mt-5 block w-full rounded-xl bg-[#EC0E58] py-3.5 text-center text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/25 transition hover:bg-[#C8104F]"
              >
                Enquire for 2027-28
              </a>
              <p className="mt-4 text-center text-sm text-[#5C6A7B]">or request a quick callback</p>

              <form id="college-callback-form" onSubmit={submitEnquiry} className="mt-3 space-y-3.5">
                <div>
                  <label className="block text-sm font-bold text-[#0B2A47]">Student name</label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Enter full name"
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0B2A47]">Phone number</label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0B2A47]">Interested program</label>
                  <input
                    type="text"
                    value={courseInterest}
                    onChange={(e) => setCourseInterest(e.target.value)}
                    placeholder={primarySec === "Engineering" ? "e.g. B.Tech CSE" : "e.g. MBA / PGDM"}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                  />
                </div>
                {errMsg && <p className="text-xs font-bold text-[#C8104F]">{errMsg}</p>}
                {sentMsg && <p className="text-xs font-bold text-emerald-700">{sentMsg}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25 transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  {sending ? "Submitting..." : "Request Callback"}
                </button>
              </form>

              <div className="mt-4 rounded-xl border border-[#DCE8F3] bg-[#F8FBFE] p-3.5 text-xs">
                <p className="font-bold text-[#0B2A47]">Admission Help ({primarySec} College)</p>
                <div className="mt-1.5 flex flex-wrap gap-3">
                  <a href={`tel:${helplineHref}`} className="font-bold text-[#0A5C91] hover:underline">
                    📞 {helplinePhone}
                  </a>
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#15803D] hover:underline"
                    >
                      💬 WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Similar Colleges — matching SchoolProfileView Similar Schools */}
      {(college.similar_colleges || []).length > 0 && (
        <section className="mt-6 bg-gradient-to-b from-[#F3F9FD] to-white py-14">
          <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Similar {primarySec} Colleges in {college.state}
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {college.similar_colleges!.map((sim) => (
                <Link
                  key={sim.id}
                  href={collegePath(sim)}
                  className="group overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#9ED8F5] hover:shadow-xl hover:shadow-[#0795DC]/10"
                >
                  <div className="aspect-[16/8] overflow-hidden bg-[#E1F1FA]">
                    {sim.cover_image_url ? (
                      <img
                        src={sim.cover_image_url}
                        alt={`${sim.name} campus`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A5C91] to-[#0795DC] p-4 text-center text-xs font-bold text-white">
                        {sim.name}
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-extrabold text-[#0B2A47] transition group-hover:text-[#0A7BBF]">
                      {sim.name}
                    </h3>
                    <p className="mt-1 text-sm text-[#707E8F]">{[sim.city, sim.state].filter(Boolean).join(", ")}</p>
                    <p className="mt-3 flex items-center justify-between text-sm">
                      <span className="font-extrabold text-[#EC0E58]">View college →</span>
                      <span className="text-[#5C6A7B]">
                        {sim.min_fee_inr ? `from ${formatInrCompact(sim.min_fee_inr)}` : sim.average_package_lpa ? `Avg ₹${sim.average_package_lpa} LPA` : "Check fees"}
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bottom CTA Banner — matching SchoolProfileView */}
      <section className="mx-auto max-w-[1720px] px-4 pb-16 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#0A5C91] via-[#0795DC] to-[#EC0E58] px-6 py-8 text-white shadow-2xl shadow-[#0795DC]/25 sm:flex-row sm:items-center sm:px-8 sm:py-10">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">Need help choosing the right {primarySec.toLowerCase()} college?</h2>
            <p className="mt-2 max-w-xl text-white/90">
              Talk to a free counsellor, compare fees, cutoffs and placements, and shortlist colleges that match your goals.
            </p>
          </div>
          <a
            href="#enquiry-sidebar"
            className="shrink-0 rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-[#0A5C91] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F0F8FF]"
          >
            Get Counselling →
          </a>
        </div>
      </section>

      <ListingHelplineBar category={primarySec} />

      {/* Mobile Sticky Action Bar — matching SchoolProfileView */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-3 border-t border-[#E1E7EE] bg-white/95 p-3 shadow-[0_-8px_24px_rgba(11,42,71,0.08)] backdrop-blur lg:hidden">
        <a
          href={`tel:${helplineHref}`}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-center text-sm font-extrabold text-white"
        >
          <Icon name="phone" className="h-4 w-4" /> Call Now
        </a>
        <a
          href="#enquiry-sidebar"
          className="flex flex-1 items-center justify-center rounded-xl bg-[#EC0E58] py-3.5 text-center text-sm font-extrabold text-white"
        >
          Enquire Now
        </a>
      </div>
    </main>
  );
}
