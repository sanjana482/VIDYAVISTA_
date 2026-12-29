"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL } from "../lib/api";
import {
  collegePath,
  formatCollegeFee,
  formatInrCompact,
  type CollegeDetail,
} from "../lib/collegesApi";
import { buildCollegeFaqs } from "../lib/collegeFaqs";
import { fullInstitutionName, getCategoryHelpline } from "../lib/editorialPlaceholders";
import { useSiteSettings } from "../lib/useSiteSettings";
import PhotoGallery from "./profile/PhotoGallery";
import ReadMore from "./profile/ReadMore";
import CollegeApplyModal from "./profile/CollegeApplyModal";
import Icon from "./Icon";
import Watermark from "./Watermark";
import ListingHelplineBar from "./ListingHelplineBar";

type Props = {
  college: CollegeDetail;
};

const TAB_SCROLL_OFFSET = 150;

export default function CollegeProfileClient({ college }: Props) {
  const router = useRouter();
  const { basicSettings, profile: siteProfile } = useSiteSettings();
  const [cutoffExam, setCutoffExam] = useState("All");
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [showAllCutoffs, setShowAllCutoffs] = useState(false);
  const [showAllFacilities, setShowAllFacilities] = useState(false);
  const [showAllRecruiters, setShowAllRecruiters] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");

  // Quick callback form in right sidebar
  const [parentName, setParentName] = useState("");
  const [mobile, setMobile] = useState("");
  const [courseInterest, setCourseInterest] = useState("");
  const [examNote, setExamNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [views, setViews] = useState(college.effective_views || 0);

  const primarySec: "Engineering" | "Management" =
    (college.sections || [])[0] === "management" ? "Management" : "Engineering";
  const fullName = fullInstitutionName(college.name, college.city, college.state);
  const locText = [college.locality, college.city, college.state].filter(Boolean).join(", ");
  const helpline = getCategoryHelpline(basicSettings, primarySec);
  const helplinePhone = helpline.phone;
  const helplineHref = helpline.telHref;
  const waDigits = helpline.whatsappDigits;

  useEffect(() => {
    try {
      const list: number[] = JSON.parse(localStorage.getItem("vv_saved_colleges") || "[]");
      setSaved(list.includes(college.id));
    } catch {}
  }, [college.id]);

  useEffect(() => {
    const base = API_URL.replace(/\/$/, "");
    fetch(`${base}/colleges/${encodeURIComponent(college.slug)}/view/`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.views) setViews(d.views);
      })
      .catch(() => {});
  }, [college.slug]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  function toggleSave() {
    const next = !saved;
    setSaved(next);
    try {
      const list: number[] = JSON.parse(localStorage.getItem("vv_saved_colleges") || "[]");
      const updated = next ? Array.from(new Set([...list, college.id])) : list.filter((x) => x !== college.id);
      localStorage.setItem("vv_saved_colleges", JSON.stringify(updated));
    } catch {}
    flash(next ? "College saved" : "Removed from saved");
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: fullName, url });
      else {
        await navigator.clipboard.writeText(url);
        flash("Link copied");
      }
    } catch {}
  }

  const cutoffExams = useMemo(() => {
    const set = new Set<string>();
    (college.cutoffs || []).forEach((c) => c.exam && set.add(c.exam));
    return ["All", ...Array.from(set)];
  }, [college.cutoffs]);

  const filteredCutoffs = useMemo(() => {
    const all = college.cutoffs || [];
    if (cutoffExam === "All") return all;
    return all.filter((c) => c.exam === cutoffExam);
  }, [college.cutoffs, cutoffExam]);

  const visibleCutoffs = useMemo(
    () => (showAllCutoffs ? filteredCutoffs : filteredCutoffs.slice(0, 6)),
    [filteredCutoffs, showAllCutoffs]
  );

  const coursesList = useMemo(() => college.courses || [], [college.courses]);
  const visibleCourses = useMemo(
    () => (showAllCourses ? coursesList : coursesList.slice(0, 6)),
    [coursesList, showAllCourses]
  );
  const courseNames = useMemo(
    () => coursesList.map((c) => c.display_name || c.degree).filter(Boolean),
    [coursesList]
  );

  const facilitiesList = useMemo(() => college.facilities || [], [college.facilities]);
  const visibleFacilities = useMemo(
    () => (showAllFacilities ? facilitiesList : facilitiesList.slice(0, 9)),
    [facilitiesList, showAllFacilities]
  );

  const recruitersList = useMemo(() => college.recruiters || [], [college.recruiters]);
  const visibleRecruiters = useMemo(
    () => (showAllRecruiters ? recruitersList : recruitersList.slice(0, 15)),
    [recruitersList, showAllRecruiters]
  );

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

  const aboutParagraphs = useMemo(() => {
    const raw = (
      college.description ||
      college.short_description ||
      `${fullName} is a leading ${primarySec.toLowerCase()} institution known for academic excellence, modern laboratories, experienced faculty, and consistent campus placements.`
    ).trim();
    const splits = raw.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    if (splits.length > 1) return splits;
    // Also split very long single-block descriptions into clean paragraphs for ReadMore
    const sentences = raw.split(/(?<=[.?!])\s+/);
    if (sentences.length >= 6) {
      const mid = Math.ceil(sentences.length / 2);
      return [sentences.slice(0, mid).join(" "), sentences.slice(mid).join(" ")];
    }
    return [raw];
  }, [college.description, college.short_description, fullName, primarySec]);

  const introSummary = useMemo(() => {
    if (college.short_description?.trim()) return college.short_description.trim();
    const parts = [
      `${fullName} is a ${college.ownership ? college.ownership.toLowerCase() + " " : ""}${primarySec.toLowerCase()} institution`,
      college.affiliation ? `affiliated to ${college.affiliation}` : "",
      `offering ${coursesList.length || "multiple"} ${primarySec.toLowerCase()} programs`,
      `with indicative annual fees ${feeRangeText}`,
    ].filter(Boolean);
    return parts.join(" ") + ".";
  }, [college.short_description, fullName, college.ownership, primarySec, college.affiliation, coursesList.length, feeRangeText]);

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

  const navTabs: Array<[string, string]> = useMemo(
    () => [
      ["about", "About"],
      ["courses", "Courses & Fees"],
      ...(college.cutoffs && college.cutoffs.length > 0 ? [["cutoffs", "Cutoffs"] as [string, string]] : []),
      ["placements", "Placements"],
      ...(facilitiesList.length > 0 ? [["facilities", "Facilities"] as [string, string]] : []),
      ["admission", "Admission"],
      ["contact", "Contact"],
      ...(galleryImages.length > 0 ? [["photos", "Photos"] as [string, string]] : []),
      ["faqs", "FAQs"],
    ],
    [college.cutoffs, facilitiesList.length, galleryImages.length]
  );

  // Sticky underline tab scroll-spy matching ProfileTabs.tsx
  const [activeTab, setActiveTab] = useState("about");
  const tabLock = useRef(false);
  const tabNavRef = useRef<HTMLElement>(null);

  const scrollToTab = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    tabLock.current = true;
    setActiveTab(id);
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - TAB_SCROLL_OFFSET + 8,
      behavior: "smooth",
    });
    window.setTimeout(() => {
      tabLock.current = false;
    }, 700);
  };

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (tabLock.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let found = navTabs[0]?.[0] ?? "about";
        for (const [id] of navTabs) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top - TAB_SCROLL_OFFSET <= 0) found = id;
        }
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
          found = navTabs[navTabs.length - 1]?.[0] ?? found;
        }
        setActiveTab((prev) => (prev === found ? prev : found));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [navTabs]);

  useEffect(() => {
    const btn = tabNavRef.current?.querySelector<HTMLElement>(`[data-tab="${activeTab}"]`);
    if (btn && tabNavRef.current) {
      const nav = tabNavRef.current;
      nav.scrollTo({ left: btn.offsetLeft - nav.clientWidth / 2 + btn.clientWidth / 2, behavior: "smooth" });
    }
  }, [activeTab]);

  async function submitEnquiry(e: FormEvent) {
    e.preventDefault();
    setErrMsg("");
    setSentMsg("");
    if (!parentName.trim() || !/^[6-9]\d{9}$/.test(mobile.replace(/\D/g, ""))) {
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
          childName: parentName.trim(),
          mobile: mobile.trim(),
          city: college.city || "",
          className: courseInterest.trim() || primarySec,
          note: `Quick Callback (${primarySec}) — ${college.slug}${examNote.trim() ? ` | Exam: ${examNote.trim()}` : ""}`,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSentMsg("Callback requested! Our counsellor will call you shortly.");
      setParentName("");
      setMobile("");
      setCourseInterest("");
      setExamNote("");
    } catch {
      setErrMsg("Could not submit right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const mapsQuery = encodeURIComponent(
    [college.name, college.address, college.locality, college.city, college.state].filter(Boolean).join(", ")
  );

  const chip = "rounded-lg px-3.5 py-2 text-xs font-extrabold";
  const ghost =
    "inline-flex items-center gap-2 rounded-xl border border-[#D6DDE5] bg-white px-5 py-3.5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0A7BBF]";

  const admissionSteps =
    primarySec === "Management"
      ? [
          {
            title: "Appear for Entrance Exam (CAT / XAT / MAT / CMAT / State ICET)",
            text: `Register and qualify in accepted management aptitude exams${college.exams?.length ? ` (${college.exams.slice(0, 4).join(", ")})` : ""} with the required graduation eligibility.`,
          },
          {
            title: "Shortlisting & WAT / GD / Personal Interview",
            text: "Shortlisted applicants participate in Written Ability Test (WAT), Group Discussion (GD), and Personal Interview (PI) rounds evaluating leadership and communication.",
          },
          {
            title: "Merit Selection, Document Verification & Fee Payment",
            text: "Final admission offers are released based on composite scores. Verify academic transcripts and pay the seat confirmation fee before the deadline.",
          },
        ]
      : [
          {
            title: "Qualify Entrance Exam (JEE Main / GATE / State CET)",
            text: `Check course-wise eligibility and appear in required entrance exams${college.exams?.length ? ` (${college.exams.slice(0, 4).join(", ")})` : ""} for B.Tech / M.Tech admission.`,
          },
          {
            title: "Online Counselling & Choice Filling",
            text: `Submit your branch preferences (${courseNames.slice(0, 3).join(", ") || "CSE, ECE, Mechanical"}) during central or state counselling rounds.`,
          },
          {
            title: "Seat Allotment, Verification & Enrollment",
            text: "Report with original marksheets, entrance scorecard, and identity proof to lock your engineering seat.",
          },
        ];

  return (
    <main className="min-h-screen bg-white pb-20 lg:pb-0">
      {/* ================= HERO — Matching ProfileHero.tsx (School Profile Layout) ================= */}
      <section className="bg-gradient-to-b from-[#F3F9FD] to-white">
        <div className="mx-auto max-w-[1720px] px-4 pb-10 pt-5 sm:px-6 lg:px-8 xl:px-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 text-sm text-[#5C6A7B]">
            <Link href="/" className="hover:text-[#0A7BBF]">Home</Link>›
            <Link href={`/schools?type=${primarySec}`} className="hover:text-[#0A7BBF]">
              {primarySec} Colleges
            </Link>›
            {college.city && (
              <>
                <Link
                  href={`/schools?type=${primarySec}&city=${encodeURIComponent(college.city)}`}
                  className="hover:text-[#0A7BBF]"
                >
                  {college.city}
                </Link>
                ›
              </>
            )}
            <span className="text-[#0B2A47]">{college.name}</span>
          </nav>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
            {/* Left: Large Campus Visual with VidyaVista Watermark + View Photos pill */}
            <div className="relative h-72 overflow-hidden rounded-3xl bg-[#E1F1FA] shadow-xl shadow-[#0A5C91]/10 sm:h-96 lg:h-[475px]">
              {college.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={college.cover_image_url}
                  alt={`${fullName} campus`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC] p-8 text-center text-white">
                  <div>
                    <div className="text-2xl font-extrabold">{fullName}</div>
                    <div className="mt-2 text-sm text-white/80">{locText}</div>
                  </div>
                </div>
              )}
              <Watermark />
              {galleryImages.length > 0 && (
                <a
                  href="#photos"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTab("photos");
                  }}
                  className="absolute bottom-4 left-4 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#0B2A47] shadow-lg transition hover:bg-[#E1F1FA]"
                >
                  <Icon name="camera" className="mr-1.5 inline h-4 w-4" /> View photos
                </a>
              )}
            </div>

            {/* Right: Chips + Logo + Heading (Name, City, State) + Intro Box + Actions */}
            <div>
              <div className="flex flex-wrap gap-2">
                <span className={`${chip} bg-[#E1F1FA] text-[#0A5C91]`}>{primarySec} College</span>
                {college.ownership && (
                  <span className={`${chip} bg-[#E9EEF4] text-[#344251]`}>{college.ownership}</span>
                )}
                {(college.institution_type || college.accreditation?.[0]) && (
                  <span className={`${chip} bg-[#FDE8EF] text-[#C8104F]`}>
                    {college.institution_type || college.accreditation?.[0]}
                  </span>
                )}
                <span className={`${chip} inline-flex items-center gap-1.5 bg-[#E4F7EC] text-[#0F7A3D]`}>
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> Admissions Open
                </span>
                {college.is_verified && (
                  <span className={`${chip} inline-flex items-center gap-1.5 border border-[#B8DAFF] bg-[#EBF5FF] text-[#0066CC]`}>
                    <Icon name="check" className="h-3.5 w-3.5 text-[#0066CC]" /> Verified College
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-4 sm:gap-5">
                {college.logo_url ? (
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-white p-1.5 shadow-md shadow-[#0A5C91]/15 sm:h-20 sm:w-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={college.logo_url}
                      alt={`${college.name} logo`}
                      className="h-full w-full object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </div>
                ) : (
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D6DDE5] bg-gradient-to-br from-[#E1F1FA] to-white p-2 text-[#0A5C91] shadow-sm sm:h-16 sm:w-16">
                    <Icon name={primarySec === "Engineering" ? "graduation" : "bulb"} className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[#0B2A47] sm:text-3xl lg:text-[2.2rem]">
                    {fullName}
                  </h1>
                  <p className="mt-1 text-sm text-[#5C6A7B]">
                    <Icon name="mapPin" className="mr-1 inline h-4 w-4 text-[#EC0E58]" />{" "}
                    {locText}
                    {college.affiliation ? ` · Affiliated to ${college.affiliation}` : ""}
                  </p>
                </div>
              </div>

              <p className="mt-5 rounded-2xl border border-[#E1E7EE] border-l-4 border-l-[#EC0E58] bg-white px-5 py-4 text-[#4E5A68]">
                {introSummary}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 text-sm text-[#5C6A7B]">
                <span className="font-extrabold text-[#C8104F]">
                  <Icon name="star" filled className="mr-1 inline h-4 w-4 align-[-2px]" />
                  {Number(college.effective_rating || 4.4).toFixed(1)}
                </span>
                {Number(college.effective_reviews_count || 0) > 0 && (
                  <>
                    <span>·</span>
                    <span>{Number(college.effective_reviews_count).toLocaleString("en-IN")} student reviews</span>
                  </>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE8F3] bg-white px-3 py-1 text-xs font-bold text-[#0A5C91]">
                  👁 {views.toLocaleString("en-IN")} views
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`tel:${helplineHref}`}
                  className="vv-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25 transition hover:-translate-y-0.5"
                >
                  <Icon name="phone" className="h-4 w-4" /> Call Helpline: {helplinePhone}
                </a>
                <button
                  type="button"
                  onClick={() => setApplyOpen(true)}
                  className="vv-btn rounded-xl bg-[#EC0E58] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/25 transition hover:-translate-y-0.5 hover:bg-[#C8104F]"
                >
                  Enquire for 2027-28
                </button>
                <button
                  type="button"
                  onClick={() => router.push(`/schools?type=${primarySec}#results`)}
                  className={ghost}
                >
                  + Add to compare
                </button>
                <button
                  type="button"
                  onClick={toggleSave}
                  aria-pressed={saved}
                  className={`${ghost} ${saved ? "!border-[#EC0E58] !text-[#EC0E58]" : ""}`}
                >
                  <Icon name="heart" filled={saved} className={`mr-1 inline h-4 w-4 ${saved ? "vv-heart" : ""}`} />
                  {saved ? "Saved" : "Save"}
                </button>
                <button type="button" onClick={share} className={ghost}>
                  <Icon name="share" className="mr-1 inline h-4 w-4" />
                  Share
                </button>
                <Link
                  href={`/login?role=school&mode=register&claim_school_name=${encodeURIComponent(college.name)}&city=${encodeURIComponent(college.city || "")}&state=${encodeURIComponent(college.state || "")}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0795DC]/40 bg-[#F0F9FF] px-4 py-3.5 text-sm font-bold text-[#0A5C91] transition hover:border-[#0795DC] hover:bg-[#E0F2FE]"
                  title="Are you the registrar or administrator? Claim this college listing"
                >
                  <Icon name="check" className="h-4 w-4 text-[#0795DC]" /> Claim College
                </Link>
              </div>
            </div>
          </div>

          {/* 8-Box Stats Bar below Hero — exact ProfileHero grid spacing */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.slice(0, 8).map((f) => (
              <div
                key={f.label}
                className="rounded-2xl border border-[#E1E7EE] bg-white px-4 py-3.5 shadow-sm sm:px-5 sm:py-4"
              >
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#687789] sm:text-[11px]">
                  {f.label}
                </span>
                <p className="mt-1.5 truncate text-base font-extrabold text-[#0B2A47] sm:text-lg lg:text-xl" title={f.value}>
                  {f.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {toast && (
          <div role="status" className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#0B2A47] px-5 py-3 text-sm font-semibold text-white shadow-xl lg:bottom-8">
            {toast}
          </div>
        )}
      </section>

      {/* ================= STICKY UNDERLINE TABS — Matching ProfileTabs.tsx ================= */}
      <div className="sticky top-[76px] z-40 border-b border-[#E1E7EE] bg-white/95 backdrop-blur sm:top-[80px]">
        <nav
          ref={tabNavRef}
          aria-label="College sections"
          className="mx-auto flex max-w-[1720px] gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 xl:px-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navTabs.map(([id, label]) => (
            <a
              key={id}
              data-tab={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToTab(id);
              }}
              aria-current={activeTab === id ? "true" : undefined}
              className={`shrink-0 border-b-[3px] px-5 py-4 text-sm font-bold transition ${
                activeTab === id
                  ? "border-[#EC0E58] text-[#0B2A47]"
                  : "border-transparent text-[#5C6A7B] hover:text-[#0A7BBF]"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>

      {/* ================= MAIN 2-COLUMN BODY — Matching SchoolProfileView ================= */}
      <div className="mx-auto grid max-w-[1720px] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] lg:px-8 xl:px-12">
        <div className="min-w-0">
          {/* 1. About with ReadMore */}
          <section id="about" className="scroll-mt-40 py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.aboutHeadingPrefix || "About"} {fullName}
            </h2>
            <div className="mt-5">
              <ReadMore paragraphs={aboutParagraphs} />
            </div>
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

          {/* 2. Courses & Fee Structure (More / Less toggle if > 6 rows) */}
          <section id="courses" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Courses &amp; Fee Structure at {fullName}
            </h2>
            {coursesList.length > 0 ? (
              <>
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
                      {visibleCourses.map((c) => (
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
                {coursesList.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCourses((v) => !v)}
                    className="mt-4 text-sm font-extrabold text-[#0A5C91] transition hover:text-[#EC0E58]"
                  >
                    {showAllCourses ? "Show fewer courses ▴" : `Show all ${coursesList.length} courses ▾`}
                  </button>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-[#5C6A7B]">
                Course-wise fee details are available on request. Click &ldquo;Enquire for 2027-28&rdquo; to receive the latest fee brochure.
              </p>
            )}
          </section>

          {/* 3. Entrance Cutoffs & Ranks (More / Less toggle if > 6 rows) */}
          {college.cutoffs && college.cutoffs.length > 0 && (
            <section id="cutoffs" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                  Entrance Cutoffs &amp; Ranks at {fullName}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {cutoffExams.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setCutoffExam(ex);
                        setShowAllCutoffs(false);
                      }}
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
              {filteredCutoffs.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllCutoffs((v) => !v)}
                  className="mt-4 text-sm font-extrabold text-[#0A5C91] transition hover:text-[#EC0E58]"
                >
                  {showAllCutoffs ? "Show fewer cutoffs ▴" : `Show all ${filteredCutoffs.length} cutoffs ▾`}
                </button>
              )}
            </section>
          )}

          {/* 4. Placements & Top Recruiters */}
          <section id="placements" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Placements &amp; Top Recruiters at {fullName}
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
            {recruitersList.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#5C6A7B]">Top Recruiters</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {visibleRecruiters.map((rec) => (
                    <span
                      key={rec.id}
                      className="rounded-full border border-[#DCE8F3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0B2A47]"
                    >
                      {rec.company_name}
                    </span>
                  ))}
                </div>
                {recruitersList.length > 15 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRecruiters((v) => !v)}
                    className="mt-3 text-sm font-extrabold text-[#0A5C91] transition hover:text-[#EC0E58]"
                  >
                    {showAllRecruiters ? "Show fewer recruiters ▴" : `Show all ${recruitersList.length} recruiters ▾`}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 5. Facilities */}
          {facilitiesList.length > 0 && (
            <section id="facilities" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                  {siteProfile?.facilitiesHeading || "Campus Facilities"} at {fullName}
                </h2>
                <span className="rounded-full bg-[#E1F1FA] px-3.5 py-1 text-xs font-extrabold text-[#0A5C91]">
                  {facilitiesList.length} Amenities
                </span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleFacilities.map((f) => (
                  <div key={f.id} className="flex items-start gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-4">
                    <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />
                    <div>
                      <div className="text-sm font-extrabold text-[#0B2A47]">{f.facility}</div>
                      {f.description && <div className="mt-0.5 text-xs text-[#5C6A7B]">{f.description}</div>}
                    </div>
                  </div>
                ))}
              </div>
              {facilitiesList.length > 9 && (
                <button
                  type="button"
                  onClick={() => setShowAllFacilities((v) => !v)}
                  className="mt-4 text-sm font-extrabold text-[#0A5C91] transition hover:text-[#EC0E58]"
                >
                  {showAllFacilities ? "Show fewer facilities ▴" : `Show all ${facilitiesList.length} facilities ▾`}
                </button>
              )}
            </section>
          )}

          {/* 6. Admission Process — Matching StaticSections.tsx Admission */}
          <section id="admission" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.admissionHeading || "Admission process 2027-28"} at {fullName}
            </h2>
            <div className="mt-5 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-[#E1F1FA] px-3 py-1.5 text-xs font-extrabold text-[#0A5C91]">
                  Admissions Open
                </span>
                <span className="font-extrabold text-[#0B2A47]">Session 2027-28 · {primarySec}</span>
              </div>
              <p className="mt-3 leading-7 text-[#5C6A7B]">
                Admissions at {fullName} follow transparent entrance merit, counselling, and verification steps for the 2027-28 academic cycle.
              </p>
            </div>
            <ol className="mt-7">
              {admissionSteps.map((s, i) => (
                <li key={s.title} className="relative flex gap-5 pb-7 last:pb-0">
                  {i < admissionSteps.length - 1 && (
                    <span
                      className="absolute left-5 top-11 h-[calc(100%-2.75rem)] w-0.5 -translate-x-1/2 bg-gradient-to-b from-[#0795DC] to-[#F7B6CB]"
                      aria-hidden
                    />
                  )}
                  <span className="vv-btn relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0A5C91] to-[#0795DC] text-sm font-extrabold text-white shadow-md shadow-[#0795DC]/30">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-extrabold text-[#0B2A47]">{s.title}</h3>
                    <p className="mt-1 leading-7 text-[#5C6A7B]">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-7 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-6">
              <h3 className="flex items-center gap-2 font-extrabold text-[#0B2A47]">
                <Icon name="file" className="h-5 w-5 text-[#0795DC]" /> Documents checklist
              </h3>
              <p className="mt-2 leading-7 text-[#5C6A7B]">
                {primarySec === "Management"
                  ? "Class 10 & 12 marksheets, Graduation marksheets / degree certificate, CAT/XAT/MAT/CMAT/ICET scorecard, photo ID proof, migration/transfer certificate, and passport-size photographs."
                  : "Class 10 & 12 marksheets, JEE Main / GATE / State CET rank card, counselling allotment letter, transfer & character certificate, category certificate (if applicable), and passport photographs."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setApplyOpen(true)}
              className="vv-btn mt-6 rounded-xl bg-[#EC0E58] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/25 transition hover:bg-[#C8104F]"
            >
              Enquire for 2027-28
            </button>
          </section>

          {/* 7. Contact & Location — Helpline only + interactive Maps embed (NO unmasked contact reveal) */}
          <section id="contact" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.contactHeading || "Contact & location"} of {fullName}
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]">Address</p>
                <p className="mt-2 leading-7 text-[#0B2A47]">
                  {[college.address, college.locality, college.city, college.state, college.pincode]
                    .filter(Boolean)
                    .join(", ")}{" "}
                  ·{" "}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0A7BBF] hover:underline"
                  >
                    View on map
                  </a>
                </p>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]">
                  {primarySec} Admission Helpline
                </p>
                <p className="mt-2 text-lg font-extrabold text-[#0B2A47]">{helplinePhone}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`tel:${helplineHref}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A5C91] px-4 py-2 text-xs font-bold text-white hover:bg-[#084A74]"
                  >
                    <Icon name="phone" className="h-3.5 w-3.5" /> Call Helpline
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
              </div>
              {college.website && (
                <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]">Website</p>
                  <a
                    href={college.website.startsWith("http") ? college.website : `https://${college.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block break-all font-bold text-[#0A7BBF] hover:underline"
                  >
                    {college.website.replace(/^https?:\/\//i, "")}
                  </a>
                </div>
              )}
              <div className="rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]">Academic Session</p>
                <p className="mt-2 font-bold text-[#0B2A47]">2027-28 Admissions Open</p>
              </div>
            </div>
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#E1E7EE] bg-[#E1F1FA]">
              <iframe
                title={`Map showing ${fullName}`}
                src={`https://maps.google.com/maps?q=${mapsQuery}&z=15&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-80 w-full border-0"
              />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute left-3 top-3 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#0A7BBF] shadow-lg hover:bg-[#E1F1FA]"
              >
                Open in Maps <Icon name="arrowUpRight" className="inline h-4 w-4" />
              </a>
            </div>
          </section>

          {/* 8. Photos */}
          {galleryImages.length > 0 && (
            <section id="photos" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
              <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                {siteProfile?.photosHeading || "Campus photos"} of {fullName}
              </h2>
              <PhotoGallery images={galleryImages} name={fullName} />
            </section>
          )}

          {/* 9. FAQs */}
          <section id="faqs" className="scroll-mt-40 border-t border-[#E1E7EE] py-10">
            <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              {siteProfile?.faqsHeadingPrefix || "FAQs about"} {fullName}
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

        {/* ================= STICKY SIDEBAR — Exact Parity with EnquirySidebar.tsx ================= */}
        <div id="enquiry-sidebar" className="pb-10 pt-10 lg:pb-0">
          <aside className="lg:sticky lg:top-[160px] lg:self-start">
            <div className="rounded-3xl border border-[#E1E7EE] bg-white p-6 shadow-xl shadow-[#0B2A47]/5">
              <h2 className="text-xl font-extrabold text-[#0B2A47]">Interested in this college?</h2>
              <p className="mt-2 text-sm text-[#5C6A7B]">Get free guidance from an admission counsellor.</p>

              <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#E1F1FA] to-[#FDE8EF] px-5 py-4">
                <p className="text-xs text-[#4E5A68]">Annual fee range</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B2A47]">{feeRangeText}</p>
              </div>

              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                className="vv-btn mt-5 w-full rounded-xl bg-[#EC0E58] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/25 transition hover:bg-[#C8104F]"
              >
                Enquire for 2027-28
              </button>
              <p className="mt-4 text-center text-sm text-[#5C6A7B]">or request a quick callback</p>

              <form id="college-callback-form" onSubmit={submitEnquiry} className="mt-3 space-y-3.5">
                <div>
                  <label className="block text-sm font-bold text-[#0B2A47]">Student name</label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Enter candidate name"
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
                  <label className="block text-sm font-bold text-[#0B2A47]">
                    {primarySec === "Management" ? "MBA / PGDM Program" : "Engineering Course / Branch"}
                  </label>
                  <input
                    type="text"
                    value={courseInterest}
                    onChange={(e) => setCourseInterest(e.target.value)}
                    placeholder={primarySec === "Engineering" ? "e.g. B.Tech CSE" : "e.g. MBA / PGDM"}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0B2A47]">Entrance Exam / Score (optional)</label>
                  <input
                    type="text"
                    value={examNote}
                    onChange={(e) => setExamNote(e.target.value)}
                    placeholder={primarySec === "Engineering" ? "e.g. JEE Main / State CET" : "e.g. CAT / MAT / ICET"}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                  />
                </div>
                {errMsg && <p className="text-xs font-bold text-[#C8104F]">{errMsg}</p>}
                {sentMsg && <p className="text-xs font-bold text-emerald-700">{sentMsg}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="vv-btn w-full rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25 transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  {sending ? "Submitting..." : "Request Callback"}
                </button>
                <p className="text-center text-xs text-[#707E8F]">Free counselling. No spam.</p>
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

              <div className="mt-5 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center">
                <p className="text-xs font-bold text-[#0B2A47]">Are you the Registrar or Dean?</p>
                <p className="mt-1 text-[11px] text-[#64748b]">
                  Claim this official listing to manage admissions, update fees, and receive student enquiries.
                </p>
                <a
                  href={`/login?role=school&mode=register&claim_school_name=${encodeURIComponent(college.name)}&city=${encodeURIComponent(college.city || "")}&state=${encodeURIComponent(college.state || "")}`}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-[#0795DC] hover:to-[#0A5C91]"
                >
                  Claim This College Listing &rarr;
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Similar Colleges */}
      {(college.similar_colleges || []).length > 0 && (
        <section className="mt-6 bg-gradient-to-b from-[#F3F9FD] to-white py-14">
          <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
              Similar {primarySec} Colleges in {college.state || college.city}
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
                      // eslint-disable-next-line @next/next/no-img-element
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
                      {fullInstitutionName(sim.name, sim.city, sim.state)}
                    </h3>
                    <p className="mt-1 text-sm text-[#707E8F]">{[sim.city, sim.state].filter(Boolean).join(", ")}</p>
                    <p className="mt-3 flex items-center justify-between text-sm">
                      <span className="font-extrabold text-[#EC0E58]">View college →</span>
                      <span className="text-[#5C6A7B]">
                        {sim.min_fee_inr
                          ? `from ${formatInrCompact(sim.min_fee_inr)}`
                          : sim.average_package_lpa
                            ? `Avg ₹${sim.average_package_lpa} LPA`
                            : "Check fees"}
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-[1720px] px-4 pb-16 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#0A5C91] via-[#0795DC] to-[#EC0E58] px-6 py-8 text-white shadow-2xl shadow-[#0795DC]/25 sm:flex-row sm:items-center sm:px-8 sm:py-10">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Need help choosing the right {primarySec.toLowerCase()} college?
            </h2>
            <p className="mt-2 max-w-xl text-white/90">
              Talk to a free counsellor, compare fees, cutoffs and placements, and shortlist colleges that match your goals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setApplyOpen(true)}
            className="shrink-0 rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-[#0A5C91] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F0F8FF]"
          >
            Get Counselling →
          </button>
        </div>
      </section>

      <ListingHelplineBar category={primarySec} />

      {/* Category-Wise Enquiry Modal Panel */}
      <CollegeApplyModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        collegeName={college.name}
        displayTitle={fullName}
        collegeSlug={college.slug}
        category={primarySec}
        city={college.city}
        state={college.state}
        courses={courseNames}
        feeRangeText={feeRangeText}
      />

      {/* Mobile Sticky Action Bar — matching SchoolProfileView */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-3 border-t border-[#E1E7EE] bg-white/95 p-3 shadow-[0_-8px_24px_rgba(11,42,71,0.08)] backdrop-blur lg:hidden">
        <a
          href={`tel:${helplineHref}`}
          className="vv-btn flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-center text-sm font-extrabold text-white"
        >
          <Icon name="phone" className="h-4 w-4" /> Call Now
        </a>
        <button
          type="button"
          onClick={() => setApplyOpen(true)}
          className="flex flex-1 items-center justify-center rounded-xl bg-[#EC0E58] py-3.5 text-center text-sm font-extrabold text-white"
        >
          Enquire Now
        </button>
      </div>
    </main>
  );
}
