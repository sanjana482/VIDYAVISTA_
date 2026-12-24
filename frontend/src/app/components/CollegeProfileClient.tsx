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

type Props = {
  college: CollegeDetail;
};

export default function CollegeProfileClient({ college }: Props) {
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

  const effectiveFaqs = useMemo(() => {
    if (college.faqs && college.faqs.length >= 4) return college.faqs;
    const autoFaqs = [
      {
        id: 901,
        question: `What courses does ${college.name}, ${locText} offer?`,
        answer: `${college.name} offers ${(college.courses || []).slice(0, 5).map((c) => c.display_name || c.degree).join(", ") || primarySec + " degree programs"}.`,
      },
      {
        id: 902,
        question: `What is the fee structure at ${college.name}, ${locText}?`,
        answer: `Fees vary by program and quota. Check the Fee Structure section above or submit an admission enquiry for exact semester fees and scholarship waivers.`,
      },
      {
        id: 903,
        question: `Which entrance exams are accepted by ${college.name}?`,
        answer: `${(college.entrance_exams || []).map((e) => e.exam).join(", ") || (primarySec === "Management" ? "CAT, MAT, XAT, CMAT and state MBA entrance tests" : "JEE Main, JEE Advanced and state engineering CETs")}.`,
      },
      {
        id: 904,
        question: `How are placements at ${college.name}?`,
        answer: college.average_package_lpa
          ? `The institute reports an average package of ₹${college.average_package_lpa} LPA${college.highest_package_lpa ? ` and highest package of ₹${college.highest_package_lpa} LPA` : ""}.`
          : `Placement assistance, internships, and industry recruitment drives are coordinated by the campus training & placement cell.`,
      },
    ];
    return [...(college.faqs || []), ...autoFaqs].slice(0, 6);
  }, [college, locText, primarySec]);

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
          className: courseInterest || primarySec,
          note: `College Enquiry (${primarySec}) — ${college.slug}`,
          source: `/college/${college.slug}`,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSentMsg("Your counselling request has been sent! A VidyaVista advisor will call you shortly.");
      setParentName("");
      setMobile("");
    } catch {
      setErrMsg("Could not submit right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F6FAFD] pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#E1E7EE] bg-gradient-to-br from-[#0B2A47] via-[#0A4D7C] to-[#0795DC] text-white">
        <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#BAE6FD]">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">›</span>
            <Link href={`/schools?type=${primarySec}`} className="hover:text-white">
              {primarySec} Colleges
            </Link>
            <span className="mx-2">›</span>
            <span className="text-white">{college.name}</span>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              {college.logo_url ? (
                <img
                  src={college.logo_url}
                  alt={`${college.name} logo`}
                  className="h-20 w-20 shrink-0 rounded-2xl border-2 border-white/30 bg-white object-contain p-1.5 shadow-lg"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : null}
              <div>
                <div className="flex flex-wrap gap-2 text-[11px] font-extrabold uppercase tracking-wider">
                  <span className="rounded-full bg-[#EC0E58] px-3 py-1 text-white">{primarySec}</span>
                  {college.ownership && (
                    <span className="rounded-full bg-white/15 px-3 py-1 text-white">{college.ownership}</span>
                  )}
                  {college.established_year && (
                    <span className="rounded-full bg-white/15 px-3 py-1 text-white">
                      Est. {college.established_year}
                    </span>
                  )}
                </div>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {college.name}
                </h1>
                <p className="mt-1.5 text-sm text-[#E0F2FE]">
                  {[college.locality, college.city, college.state].filter(Boolean).join(", ")}
                  {college.affiliation ? ` · Affiliated to ${college.affiliation}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-[10px] font-bold uppercase text-[#BAE6FD]">Rating</div>
                <div className="text-xl font-extrabold text-white">
                  ★ {Number(college.effective_rating || 4.4).toFixed(1)}
                  {Number(college.effective_reviews_count || 0) > 0 && (
                    <span className="ml-1.5 text-xs font-semibold text-[#BAE6FD]">
                      ({Number(college.effective_reviews_count).toLocaleString("en-IN")} reviews)
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-[10px] font-bold uppercase text-[#BAE6FD]">Avg CTC</div>
                <div className="text-xl font-extrabold text-white">
                  {college.average_package_lpa ? `₹${college.average_package_lpa} LPA` : "—"}
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-[#EEF6FC] px-4 py-3 text-[#0A5C91] shadow-sm">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 text-[#0795DC]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#5C6A7B]">Campus Views</div>
                  <div className="text-lg font-extrabold leading-tight text-[#0B2A47]">
                    {views.toLocaleString("en-IN")} views
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Nav */}
      <div className="sticky top-0 z-30 border-b border-[#E1E7EE] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 lg:px-8">
          {[
            ["#about", "About"],
            ["#courses", "Courses & Fees"],
            ["#cutoffs", "Cutoffs"],
            ["#placements", "Placements"],
            ["#facilities", "Facilities"],
            ["#faqs", "FAQs"],
          ].map(([href, lbl]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 rounded-full border border-[#E1E7EE] bg-[#F8FAFC] px-4 py-1.5 text-xs font-extrabold text-[#0B2A47] transition hover:border-[#0795DC] hover:bg-[#EEF8FE] hover:text-[#0795DC]"
            >
              {lbl}
            </a>
          ))}
        </div>
      </div>

      {/* Main 2-Column Body */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-5 lg:grid-cols-[1fr_340px] lg:px-8">
        <div className="space-y-8">
          {/* About */}
          <section id="about" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
            <h2 className="border-l-4 border-[#0795DC] pl-3 text-xl font-extrabold text-[#0B2A47]">
              About {college.name}{locText ? `, ${locText}` : ""}
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#4E5A68]">
              {college.description || college.campus_description || `${college.name} is a premier higher education institution located in ${locText}.`}
            </p>
            {(college.highlights || []).length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {college.highlights!.slice(0, 9).map((h) => (
                  <div key={h.id} className="rounded-xl border border-[#E1E7EE] bg-[#F8FAFC] p-3.5">
                    <div className="text-[11px] font-bold uppercase text-[#7B8794]">{h.label}</div>
                    <div className="mt-1 text-sm font-extrabold text-[#0B2A47]">{h.value}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Courses & Fees */}
          <section id="courses" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
            <h2 className="border-l-4 border-[#EC0E58] pl-3 text-xl font-extrabold text-[#0B2A47]">
              Courses &amp; Fee Structure of {college.name}{locText ? `, ${locText}` : ""}
            </h2>
            {(college.courses || []).length === 0 ? (
              <p className="mt-3 text-sm text-[#4E5A68]">Detailed course intake available via official prospectus.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#0B2A47] text-white">
                    <tr>
                      <th className="rounded-tl-xl px-4 py-3 font-bold">Course</th>
                      <th className="px-4 py-3 font-bold">Duration</th>
                      <th className="px-4 py-3 font-bold">Eligibility</th>
                      <th className="rounded-tr-xl px-4 py-3 text-right font-bold">Fees</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {college.courses!.slice(0, 30).map((c) => (
                      <tr key={c.id} className="hover:bg-[#F7FBFE]">
                        <td className="px-4 py-3 font-bold text-[#0B2A47]">
                          {c.display_name || [c.degree, c.specialization].filter(Boolean).join(" — ")}
                        </td>
                        <td className="px-4 py-3 text-[#4E5A68]">{c.duration || "Full Time"}</td>
                        <td className="max-w-xs px-4 py-3 text-xs text-[#4E5A68]">{c.eligibility || "As per norms"}</td>
                        <td className="px-4 py-3 text-right font-extrabold text-[#EC0E58]">
                          {c.fee_raw_text || formatCollegeFee(c.fee_min_inr, c.fee_max_inr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(college.fees || []).length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#0A5C91]">
                  Detailed Fee Breakdown
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {college.fees!.slice(0, 8).map((f) => (
                    <div key={f.id} className="rounded-xl border border-[#E1E7EE] bg-[#F8FAFC] p-4">
                      <div className="text-xs font-extrabold text-[#0B2A47]">{f.label}</div>
                      <div className="mt-1 text-sm font-extrabold text-[#0795DC]">
                        {f.raw_text ||
                          (f.annual_fee_min_inr ? `${formatInrCompact(f.annual_fee_min_inr)} / yr` : "On request")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Cutoffs */}
          {(college.cutoffs || []).length > 0 && (
            <section id="cutoffs" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="border-l-4 border-[#0795DC] pl-3 text-xl font-extrabold text-[#0B2A47]">
                  Entrance Cutoffs of {college.name}{locText ? `, ${locText}` : ""}
                </h2>
                <select
                  value={cutoffExam}
                  onChange={(e) => setCutoffExam(e.target.value)}
                  className="rounded-full border border-[#D6DDE5] bg-white px-4 py-1.5 text-xs font-bold text-[#0B2A47]"
                >
                  {cutoffExams.map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EEF8FE] text-[#0B2A47]">
                    <tr>
                      <th className="px-3 py-2.5 font-extrabold">Exam</th>
                      <th className="px-3 py-2.5 font-extrabold">Course</th>
                      <th className="px-3 py-2.5 font-extrabold">Category</th>
                      <th className="px-3 py-2.5 text-right font-extrabold">Opening</th>
                      <th className="px-3 py-2.5 text-right font-extrabold">Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {visibleCutoffs.map((co) => (
                      <tr key={co.id}>
                        <td className="px-3 py-2.5 font-bold text-[#0B2A47]">{co.exam} {co.year || ""}</td>
                        <td className="px-3 py-2.5 text-[#4E5A68]">{co.course}</td>
                        <td className="px-3 py-2.5 text-[#4E5A68]">{co.category}</td>
                        <td className="px-3 py-2.5 text-right font-semibold">{co.opening_rank ?? "—"}</td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-[#EC0E58]">{co.closing_rank ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Placements & Recruiters */}
          {((college.placements || []).length > 0 || college.average_package_lpa || college.highest_package_lpa) && (
            <section id="placements" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
              <h2 className="border-l-4 border-[#EC0E58] pl-3 text-xl font-extrabold text-[#0B2A47]">
                Placements &amp; Recruiters of {college.name}{locText ? `, ${locText}` : ""}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#EEF8FE] p-4">
                  <div className="text-[11px] font-bold uppercase text-[#0A5C91]">Highest Package</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#0B2A47]">
                    {college.highest_package_lpa ? `₹${college.highest_package_lpa} LPA` : "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFF2F6] p-4">
                  <div className="text-[11px] font-bold uppercase text-[#EC0E58]">Average Package</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#0B2A47]">
                    {college.average_package_lpa ? `₹${college.average_package_lpa} LPA` : "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4">
                  <div className="text-[11px] font-bold uppercase text-[#5C6A7B]">Placement Rate</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#0B2A47]">
                    {college.placement_percent ? `${college.placement_percent}%` : "Verified"}
                  </div>
                </div>
              </div>
              {(college.recruiters || []).length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {college.recruiters!.slice(0, 24).map((r) => (
                    <span
                      key={r.id}
                      className="rounded-full border border-[#E1E7EE] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0B2A47]"
                    >
                      {r.company_name}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Facilities */}
          {(college.facilities || []).length > 0 && (
            <section id="facilities" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
              <h2 className="border-l-4 border-[#0795DC] pl-3 text-xl font-extrabold text-[#0B2A47]">
                Campus Facilities of {college.name}{locText ? `, ${locText}` : ""}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {college.facilities!.map((f) => (
                  <span
                    key={f.id}
                    className="rounded-full border border-[#BAE6FD] bg-[#EEF8FE] px-3.5 py-1.5 text-xs font-bold text-[#0A5C91]"
                  >
                    ✓ {f.facility}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* FAQs */}
          <section id="faqs" className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
            <h2 className="border-l-4 border-[#EC0E58] pl-3 text-xl font-extrabold text-[#0B2A47]">
              FAQs about {college.name}{locText ? `, ${locText}` : ""}
            </h2>
            <div className="mt-4 space-y-3">
              {effectiveFaqs.map((fq, idx) => (
                <div key={fq.id || idx} className="overflow-hidden rounded-xl border border-[#E1E7EE]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full items-center justify-between bg-[#F8FAFC] px-4 py-3 text-left text-sm font-extrabold text-[#0B2A47]"
                  >
                    <span>{fq.question}</span>
                    <span className="ml-3 text-[#EC0E58]">{openFaq === idx ? "−" : "+"}</span>
                  </button>
                  {openFaq === idx && (
                    <div className="bg-white px-4 py-3 text-sm leading-6 text-[#4E5A68]">{fq.answer}</div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Similar Colleges */}
          {(college.similar_colleges || []).length > 0 && (
            <section className="rounded-2xl border border-[#E1E7EE] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-[#0B2A47]">
                Similar {primarySec} Colleges in {college.state}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {college.similar_colleges!.map((sim) => (
                  <Link
                    key={sim.id}
                    href={collegePath(sim)}
                    className="rounded-xl border border-[#E1E7EE] p-4 transition hover:border-[#0795DC]"
                  >
                    <div className="text-sm font-extrabold text-[#0B2A47]">{sim.name}</div>
                    <div className="mt-1 text-xs text-[#5C6A7B]">
                      {[sim.city, sim.state].filter(Boolean).join(", ")}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Counselling Sidebar */}
        <aside>
          <div className="sticky top-20 overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white shadow-lg">
            <div className="bg-gradient-to-r from-[#0B2A47] to-[#0795DC] px-5 py-4 text-white">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#BAE6FD]">
                Free Admission Support
              </span>
              <h3 className="mt-0.5 text-lg font-extrabold">Enquire for {college.name}</h3>
            </div>
            <form onSubmit={submitEnquiry} className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0B2A47]">Student Name *</label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Enter full name"
                  className="h-10 w-full rounded-xl border border-[#D6DDE5] px-3 text-sm text-[#0B2A47]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0B2A47]">Mobile Number *</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="h-10 w-full rounded-xl border border-[#D6DDE5] px-3 text-sm text-[#0B2A47]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0B2A47]">Interested Program</label>
                <input
                  type="text"
                  value={courseInterest}
                  onChange={(e) => setCourseInterest(e.target.value)}
                  placeholder={primarySec === "Engineering" ? "e.g. B.Tech CSE" : "e.g. MBA / PGDM"}
                  className="h-10 w-full rounded-xl border border-[#D6DDE5] px-3 text-sm text-[#0B2A47]"
                />
              </div>
              {errMsg && <p className="text-xs font-bold text-red-600">{errMsg}</p>}
              {sentMsg && <p className="text-xs font-bold text-emerald-700">{sentMsg}</p>}
              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#FF6B9A] py-3 text-sm font-extrabold text-white shadow transition hover:opacity-95 disabled:opacity-60"
              >
                {sending ? "Submitting..." : "Get Free Counselling →"}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </main>
  );
}
