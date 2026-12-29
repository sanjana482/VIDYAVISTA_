"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "../../lib/api";
import Icon from "../Icon";

type Props = {
  open: boolean;
  onClose: () => void;
  collegeName: string;
  displayTitle?: string;
  collegeSlug: string;
  category: "Engineering" | "Management";
  city?: string;
  state?: string;
  courses: string[];
  feeRangeText: string;
};

const STEPS = ["Program & Exam", "Contact", "Review"];
const NOTE_MAX = 500;

const ENG_EXAMS = [
  "JEE Main",
  "JEE Advanced",
  "GATE",
  "BITSAT / VITEEE / SRMJEEE",
  "State CET (EAMCET / MHT-CET / KCET / WBJEE)",
  "Class 12 Merit / Direct",
  "Planning to Appear",
];

const MGMT_EXAMS = [
  "CAT",
  "XAT",
  "MAT / CMAT / ATMA",
  "GMAT / NMAT / SNAP",
  "State MBA CET / ICET",
  "Graduation Merit / Direct",
  "Planning to Appear",
];

export default function CollegeApplyModal({
  open,
  onClose,
  collegeName,
  displayTitle,
  collegeSlug,
  category,
  city = "",
  state = "",
  courses,
  feeRangeText,
}: Props) {
  const isMgmt = category === "Management";
  const programOptions =
    courses.length > 0
      ? courses
      : isMgmt
        ? ["MBA (Master of Business Administration)", "PGDM", "Executive MBA", "BBA + MBA Integrated"]
        : ["B.Tech (Bachelor of Technology)", "B.E. (Bachelor of Engineering)", "M.Tech", "Diploma in Engineering"];
  const examOptions = isMgmt ? MGMT_EXAMS : ENG_EXAMS;

  const [step, setStep] = useState(0);
  const [studentName, setStudentName] = useState("");
  const [program, setProgram] = useState(programOptions[0] || "");
  const [exam, setExam] = useState(examOptions[0] || "");
  const [score, setScore] = useState("");
  const [session, setSession] = useState<"2027-28" | "2026-27">("2027-28");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [applicantCity, setApplicantCity] = useState("");
  const [note, setNote] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(false);

  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem("vv_portal_user");
      const u = raw ? JSON.parse(raw) : null;
      if (u) {
        if (!studentName && (u.studentName || u.name)) setStudentName(u.studentName || u.name);
        if (!mobile && u.mobile) setMobile(String(u.mobile).replace(/\D/g, "").slice(0, 10));
        if (!email && u.email) setEmail(u.email);
      }
    } catch {}
    if (!program && programOptions.length > 0) setProgram(programOptions[0]);
    if (!exam && examOptions.length > 0) setExam(examOptions[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = useCallback(() => {
    onClose();
    if (done) {
      setStep(0);
      setDone(false);
      setErrors({});
      setSendError("");
    }
  }, [done, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(
      () => dialog.current?.querySelector<HTMLElement>("input,select,textarea,button[data-autofocus]")?.focus(),
      60
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (studentName.trim().length < 2) e.studentName = "Please enter the applicant's full name.";
      if (!program.trim()) e.program = "Please choose a program / branch.";
    }
    if (s === 1) {
      if (!/^[6-9]\d{9}$/.test(mobile)) e.mobile = "Enter a valid 10-digit Indian mobile number.";
      if (email && !/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email address.";
      if (applicantCity.trim().length < 2) e.applicantCity = "Please enter your current city.";
    }
    if (s === 2 && !terms) {
      e.terms = "Please accept the Terms & Privacy Policy to submit.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!validate(2)) return;
    setSending(true);
    setSendError("");
    try {
      const base = API_URL.replace(/\/$/, "");
      const detailsNote = [
        `College Enquiry (${category}) — ${collegeSlug}`,
        `Program: ${program}`,
        `Entrance Exam: ${exam}${score.trim() ? ` (${score.trim()})` : ""}`,
        `Session: ${session}`,
        note.trim() ? `Notes: ${note.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | ");
      const res = await fetch(`${base}/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: collegeName,
          parentName: studentName.trim(),
          childName: studentName.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          city: applicantCity.trim() || city || state,
          className: program,
          session,
          note: detailsNote,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setDone(true);
    } catch {
      setSendError("Could not submit enquiry right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  const field = (bad?: string) =>
    `mt-2 h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-[#0B2A47] outline-none transition placeholder:text-[#8896A6] focus:ring-4 ${
      bad ? "border-[#EC0E58] focus:ring-[#EC0E58]/15" : "border-[#D6DDE5] focus:border-[#0795DC] focus:ring-[#0795DC]/15"
    }`;
  const labelCls = "block text-sm font-bold text-[#0B2A47]";
  const Err = ({ k }: { k: string }) =>
    errors[k] ? (
      <p role="alert" className="mt-1.5 text-[13px] font-semibold text-[#C8104F]">
        {errors[k]}
      </p>
    ) : null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#071b2e]/70 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="college-apply-title"
        className="flex max-h-[94vh] w-full max-w-[700px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl shadow-[#0B2A47]/40 sm:rounded-[28px]"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0795DC] to-[#EC0E58]" />

        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-8">
          <div>
            <h2 id="college-apply-title" className="text-xl font-extrabold leading-tight tracking-tight text-[#0B2A47] sm:text-2xl">
              {done ? "Admission Enquiry Sent" : `Apply to ${displayTitle || collegeName}`}
            </h2>
            <p className="mt-1 text-sm text-[#5C6A7B]">
              {category} Admissions · Session {session} · {feeRangeText}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E9F3FA] text-lg text-[#0A5C91] transition hover:bg-[#FDE8EF] hover:text-[#C8104F]"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        {!done && (
          <ol className="grid grid-cols-3 gap-3 px-6 pt-4 sm:px-8" aria-label="Progress">
            {STEPS.map((s, i) => {
              const st = i < step ? "done" : i === step ? "now" : "todo";
              return (
                <li key={s}>
                  <button
                    type="button"
                    disabled={st !== "done"}
                    onClick={() => {
                      if (st === "done") {
                        setErrors({});
                        setStep(i);
                      }
                    }}
                    className="block w-full text-left disabled:cursor-default"
                  >
                    <span
                      className={`block h-1 rounded-full transition-colors ${
                        st === "done" ? "bg-[#0795DC]" : st === "now" ? "bg-[#EC0E58]" : "bg-[#E1E7EE]"
                      }`}
                    />
                    <span
                      className={`mt-2 flex items-center gap-1.5 text-[13px] font-bold ${
                        st === "now" ? "text-[#0B2A47]" : st === "done" ? "text-[#0A7BBF]" : "text-[#8896A6]"
                      }`}
                    >
                      {st === "done" ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
                      {i + 1}. {s}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {done ? (
            <div role="status" className="py-4 text-center">
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#0795DC] to-[#EC0E58] text-white shadow-xl shadow-[#0795DC]/30">
                <Icon name="check" className="h-10 w-10" />
              </span>
              <h3 className="mt-6 text-2xl font-extrabold text-[#0B2A47]">
                Thank you, {studentName.split(" ")[0]}!
              </h3>
              <p className="mx-auto mt-3 max-w-md leading-7 text-[#5C6A7B]">
                Your {category.toLowerCase()} admission enquiry for <strong className="text-[#0B2A47]">{program}</strong> at{" "}
                <strong className="text-[#0B2A47]">{collegeName}</strong> has been received. Expect a call on{" "}
                <strong className="text-[#0B2A47]">+91 {mobile}</strong>.
              </p>
              <button
                type="button"
                data-autofocus
                onClick={close}
                className="mt-7 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-8 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25"
              >
                Done
              </button>
            </div>
          ) : step === 0 ? (
            <div className="space-y-4">
              <h3 className="text-xl font-extrabold text-[#0B2A47]">
                {isMgmt ? "MBA / PGDM Program & Entrance Details" : "Engineering Branch & Entrance Details"}
              </h3>
              <div>
                <label htmlFor="ca-name" className={labelCls}>Applicant&apos;s Full Name *</label>
                <input
                  id="ca-name"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    if (errors.studentName) setErrors((p) => ({ ...p, studentName: "" }));
                  }}
                  placeholder="Enter candidate name"
                  className={field(errors.studentName)}
                />
                <Err k="studentName" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ca-prog" className={labelCls}>
                    {isMgmt ? "Management Program *" : "Engineering Course / Branch *"}
                  </label>
                  <select
                    id="ca-prog"
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className={field(errors.program)}
                  >
                    {programOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <Err k="program" />
                </div>
                <div>
                  <label htmlFor="ca-session" className={labelCls}>Admission Session</label>
                  <select
                    id="ca-session"
                    value={session}
                    onChange={(e) => setSession(e.target.value as "2027-28" | "2026-27")}
                    className={field()}
                  >
                    <option value="2027-28">2027-28</option>
                    <option value="2026-27">2026-27</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ca-exam" className={labelCls}>Entrance Exam</label>
                  <select id="ca-exam" value={exam} onChange={(e) => setExam(e.target.value)} className={field()}>
                    {examOptions.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ca-score" className={labelCls}>
                    {isMgmt ? "Percentile / Score (optional)" : "Rank / Percentile (optional)"}
                  </label>
                  <input
                    id="ca-score"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    placeholder={isMgmt ? "e.g. 92 percentile" : "e.g. 95%ile / AIR 18500"}
                    className={field()}
                  />
                </div>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="space-y-4">
              <h3 className="text-xl font-extrabold text-[#0B2A47]">Contact &amp; Location Details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ca-mob" className={labelCls}>10-Digit Mobile Number *</label>
                  <input
                    id="ca-mob"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                      if (errors.mobile) setErrors((p) => ({ ...p, mobile: "" }));
                    }}
                    placeholder="9876543210"
                    className={field(errors.mobile)}
                  />
                  <Err k="mobile" />
                </div>
                <div>
                  <label htmlFor="ca-email" className={labelCls}>Email Address (optional)</label>
                  <input
                    id="ca-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                    }}
                    placeholder="name@example.com"
                    className={field(errors.email)}
                  />
                  <Err k="email" />
                </div>
              </div>
              <div>
                <label htmlFor="ca-city" className={labelCls}>Your Current City / State *</label>
                <input
                  id="ca-city"
                  value={applicantCity}
                  onChange={(e) => {
                    setApplicantCity(e.target.value);
                    if (errors.applicantCity) setErrors((p) => ({ ...p, applicantCity: "" }));
                  }}
                  placeholder={city ? `e.g. ${city}` : "e.g. Hyderabad, Pune, Bengaluru"}
                  className={field(errors.applicantCity)}
                />
                <Err k="applicantCity" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="text-xl font-extrabold text-[#0B2A47]">Review &amp; Submit Enquiry</h3>
              <div className="rounded-2xl border border-[#DCE8F3] bg-[#F8FBFE] p-4 text-sm space-y-1.5">
                <p><strong className="text-[#0B2A47]">College:</strong> {collegeName}</p>
                <p><strong className="text-[#0B2A47]">Applicant:</strong> {studentName}</p>
                <p><strong className="text-[#0B2A47]">Program:</strong> {program} ({session})</p>
                <p><strong className="text-[#0B2A47]">Entrance Exam:</strong> {exam}{score.trim() ? ` (${score.trim()})` : ""}</p>
                <p><strong className="text-[#0B2A47]">Mobile:</strong> +91 {mobile} · <strong className="text-[#0B2A47]">City:</strong> {applicantCity}</p>
              </div>
              <div>
                <label htmlFor="ca-note" className={labelCls}>Hostel, Scholarship or Fee Question (optional)</label>
                <textarea
                  id="ca-note"
                  rows={3}
                  maxLength={NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ask about placements, hostel fees, merit scholarship or counselling dates..."
                  className="mt-2 w-full rounded-xl border border-[#D6DDE5] bg-white p-3.5 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#4E5A68] cursor-pointer">
                <input
                  type="checkbox"
                  checked={terms}
                  onChange={(e) => {
                    setTerms(e.target.checked);
                    if (errors.terms) setErrors((p) => ({ ...p, terms: "" }));
                  }}
                  className="mt-0.5 h-4 w-4 rounded accent-[#EC0E58]"
                />
                <span>
                  I authorize VidyaVista and {collegeName} admission counsellors to contact me via phone, SMS or WhatsApp regarding {session} admissions.
                </span>
              </label>
              <Err k="terms" />
              {sendError && <p role="alert" className="text-sm font-bold text-[#C8104F]">{sendError}</p>}
            </div>
          )}
        </div>

        {!done && (
          <div className="flex items-center justify-between gap-3 border-t border-[#E1E7EE] bg-[#F8FAFC] px-6 py-4 sm:px-8">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(step - 1);
                }}
                className="rounded-xl border border-[#D6DDE5] bg-white px-5 py-3 text-sm font-bold text-[#0B2A47] hover:border-[#0795DC]"
              >
                ← Back
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#5C6A7B]">100% Free Admission Support</span>
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => {
                  if (validate(step)) setStep(step + 1);
                }}
                className="rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-7 py-3 text-sm font-extrabold text-white shadow-md"
              >
                Continue →
              </button>
            ) : (
              <button
                type="button"
                disabled={sending}
                onClick={submit}
                className="rounded-xl bg-[#EC0E58] px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/25 hover:bg-[#C8104F] disabled:opacity-60"
              >
                {sending ? "Submitting..." : "Submit Enquiry →"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
