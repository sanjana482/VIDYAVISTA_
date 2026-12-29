"use client";

import Link from "next/link";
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
      setTimeout(() => {
        setDone(false);
        setStep(0);
        setErrors({});
        setSendError("");
      }, 200);
    }
  }, [onClose, done]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open) return null;

  const validate = (targetStep: number) => {
    const e: Record<string, string> = {};
    if (targetStep === 0) {
      if (!studentName.trim()) e.studentName = "Please enter the student/applicant name";
      if (!program.trim()) e.program = "Please select a program";
    }
    if (targetStep === 1) {
      if (!/^[6-9]\d{9}$/.test(mobile)) e.mobile = "Enter a valid 10-digit Indian mobile number";
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address";
      if (!applicantCity.trim()) e.applicantCity = "Please enter your current city";
    }
    if (targetStep === 2) {
      if (!terms) e.terms = "Please accept the Terms & Privacy Policy before submitting";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goto = (n: number) => {
    setErrors({});
    setStep(n);
  };

  const submit = async () => {
    if (!validate(2)) return;
    setSending(true);
    setSendError("");
    const details = [
      `Category: ${category}`,
      `Program: ${program}`,
      `Entrance Exam: ${exam}${score.trim() ? ` (${score.trim()})` : ""}`,
      `Session: ${session}`,
      city || state ? `College Location: ${[city, state].filter(Boolean).join(", ")}` : "",
      note.trim() ? `Note: ${note.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      const res = await fetch(`${API_URL}/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school_name: collegeName,
          school_slug: collegeSlug,
          parent_name: studentName.trim(),
          child_name: studentName.trim(),
          child_class: program,
          session,
          mobile,
          email: email.trim(),
          city: applicantCity.trim(),
          message: details,
        }),
      });
      if (!res.ok) throw new Error("Failed to submit enquiry");
      setDone(true);
    } catch {
      setSendError("Could not send enquiry right now. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  const field = (err?: string) =>
    `mt-1.5 h-12 w-full rounded-xl border px-4 text-[15px] text-[#0B2A47] outline-none transition placeholder:text-[#8896A6] bg-white ${
      err
        ? "border-[#EC0E58] ring-4 ring-[#EC0E58]/15"
        : "border-[#D6DDE5] focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
    }`;
  const labelCls = "block text-sm font-semibold text-[#0B2A47]";
  const Err = ({ k }: { k: string }) =>
    errors[k] ? (
      <p role="alert" className="mt-1.5 text-xs font-semibold text-[#C8104F]">
        {errors[k]}
      </p>
    ) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B2A47]/65 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={close}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="college-apply-title"
        onClick={(e) => e.stopPropagation()}
        className="vv-pop flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white text-[#0B2A47] shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="border-b border-[#E1E7EE] bg-white px-6 pb-4 pt-6 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="college-apply-title" className="text-2xl font-extrabold text-[#0B2A47] leading-snug">
                Apply to {displayTitle || collegeName}
              </h2>
              <p className="mt-1 text-sm text-[#707E8F]">
                {category} Admissions · Session {session}
                {feeRangeText ? ` · ${feeRangeText}` : " · Admissions Open"}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E1F1FA] text-[#0A5C91] transition hover:bg-[#0795DC] hover:text-white"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>

          {!done && (
            <ol className="mt-5 grid grid-cols-3 gap-2">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <button
                    type="button"
                    disabled={i > step}
                    onClick={() => i < step && goto(i)}
                    className={`w-full border-t-[3px] pt-2 text-left text-xs font-extrabold transition ${
                      i === step
                        ? "border-[#EC0E58] text-[#0B2A47]"
                        : i < step
                          ? "border-[#0795DC] text-[#0A7BBF]"
                          : "border-[#E1E7EE] text-[#8896A6]"
                    }`}
                  >
                    {i < step ? "✓ " : `${i + 1}. `}
                    {s}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 text-[#0B2A47] sm:px-8">
          {done ? (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E1F1FA] text-[#0A7BBF]">
                <Icon name="check" className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-[#0B2A47]">Admission Enquiry Received</h3>
              <p className="mx-auto mt-3 max-w-md leading-7 text-[#4E5A68]">
                Thank you, <strong className="text-[#0B2A47]">{studentName}</strong>. Our{" "}
                {category.toLowerCase()} admissions team for{" "}
                <strong className="text-[#0B2A47]">{displayTitle || collegeName}</strong> will contact you on{" "}
                <strong className="text-[#0B2A47]">+91 {mobile}</strong> with fee details, cutoffs and counselling dates.
              </p>
              <button
                type="button"
                onClick={close}
                className="vv-btn mt-7 rounded-xl bg-[#EC0E58] px-8 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/30 hover:bg-[#C8104F]"
              >
                Done
              </button>
            </div>
          ) : step === 0 ? (
            <div>
              <h3 className="text-xl font-extrabold text-[#0B2A47]">
                {isMgmt ? "Program & Management Exam Details" : "Branch & Entrance Exam Details"}
              </h3>
              <div className="mt-5 space-y-5">
                <div>
                  <label htmlFor="ca-name" className={labelCls}>
                    Student / Applicant full name
                  </label>
                  <input
                    id="ca-name"
                    value={studentName}
                    onChange={(e) => {
                      setStudentName(e.target.value);
                      if (errors.studentName) setErrors((p) => ({ ...p, studentName: "" }));
                    }}
                    placeholder="Enter student full name"
                    className={field(errors.studentName)}
                    autoComplete="name"
                  />
                  <Err k="studentName" />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ca-prog" className={labelCls}>
                      {isMgmt ? "Management program" : "Engineering course / branch"}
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
                    <label htmlFor="ca-session" className={labelCls}>
                      Academic session
                    </label>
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
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ca-exam" className={labelCls}>
                      Entrance exam
                    </label>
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
                      {isMgmt ? "Percentile / score (optional)" : "Rank / percentile (optional)"}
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
              {feeRangeText && (
                <div role="status" className="vv-pop mt-6 rounded-2xl bg-gradient-to-br from-[#E6F4FC] to-[#FDE8EF] px-5 py-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0A5C91]">
                    Indicative fee · {program} · {session}
                  </p>
                  <p className="mt-1.5 text-[15px] font-extrabold text-[#0B2A47]">{feeRangeText}</p>
                  <p className="mt-1 text-[13px] text-[#5C6A7B]">
                    Final tuition &amp; hostel fees are confirmed directly by the college.
                  </p>
                </div>
              )}
            </div>
          ) : step === 1 ? (
            <div>
              <h3 className="text-xl font-extrabold text-[#0B2A47]">Contact &amp; location details</h3>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ca-mob" className={labelCls}>
                    Mobile number
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-[1.15rem] text-[15px] font-semibold text-[#5C6A7B]">
                      +91
                    </span>
                    <input
                      id="ca-mob"
                      inputMode="numeric"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                        if (errors.mobile) setErrors((p) => ({ ...p, mobile: "" }));
                      }}
                      placeholder="10-digit number"
                      className={`${field(errors.mobile)} pl-14`}
                      autoComplete="tel-national"
                    />
                  </div>
                  <Err k="mobile" />
                </div>
                <div>
                  <label htmlFor="ca-email" className={labelCls}>
                    Email (optional)
                  </label>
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
                    autoComplete="email"
                  />
                  <Err k="email" />
                </div>
              </div>
              <div className="mt-5">
                <label htmlFor="ca-city" className={labelCls}>
                  Your city
                </label>
                <input
                  id="ca-city"
                  value={applicantCity}
                  onChange={(e) => {
                    setApplicantCity(e.target.value);
                    if (errors.applicantCity) setErrors((p) => ({ ...p, applicantCity: "" }));
                  }}
                  placeholder={city ? `e.g. ${city}` : "e.g. Hyderabad, Pune, Bengaluru"}
                  className={field(errors.applicantCity)}
                  autoComplete="address-level2"
                />
                <Err k="applicantCity" />
              </div>
            </div>
          ) : (
            <div>
              <h3 className="text-xl font-extrabold text-[#0B2A47]">Review and submit</h3>
              <dl className="mt-5 divide-y divide-[#E1E7EE] overflow-hidden rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD]">
                {[
                  ["College", collegeName, null],
                  ["Applicant", studentName, 0],
                  ["Program", program, 0],
                  ["Session", session, 0],
                  ["Exam", score.trim() ? `${exam} (${score.trim()})` : exam, 0],
                  ["Mobile", `+91 ${mobile}`, 1],
                  ["Email", email.trim() || "Not provided", 1],
                  ["City", applicantCity, 1],
                ].map(([k, v, s]) => (
                  <div
                    key={k as string}
                    className="grid grid-cols-[100px_1fr_auto] items-center gap-3 px-5 py-3 text-[15px]"
                  >
                    <dt className="text-[#5C6A7B]">{k}</dt>
                    <dd className="min-w-0 break-words font-bold text-[#0B2A47]">{v}</dd>
                    {s !== null ? (
                      <button
                        type="button"
                        onClick={() => goto(s as number)}
                        className="text-xs font-extrabold text-[#0A7BBF] hover:text-[#EC0E58]"
                      >
                        Edit
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))}
              </dl>

              <div className="mt-6">
                <label htmlFor="ca-note" className={labelCls}>
                  Message for the college <span className="font-semibold text-[#8896A6]">(optional)</span>
                </label>
                <textarea
                  id="ca-note"
                  rows={4}
                  maxLength={NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Write a short message for the college, e.g. questions about placements, hostel fees, scholarships or counselling."
                  className="mt-2 w-full resize-none rounded-xl border border-[#D6DDE5] bg-white px-4 py-3 text-[15px] text-[#0B2A47] outline-none transition placeholder:text-[#8896A6] focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15"
                />
                <p className="mt-1 text-right text-xs text-[#8896A6]">
                  {note.length}/{NOTE_MAX}
                </p>
              </div>

              <label
                id="ca-terms"
                className={`mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm leading-6 transition ${
                  errors.terms
                    ? "border-[#EC0E58] bg-[#FDF0F5]"
                    : terms
                      ? "border-[#0795DC] bg-[#F1F9FE]"
                      : "border-[#E1E7EE] bg-white hover:border-[#9ED8F5]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={terms}
                  onChange={(e) => {
                    setTerms(e.target.checked);
                    if (errors.terms) setErrors((p) => ({ ...p, terms: "" }));
                  }}
                  className="mt-1 h-[18px] w-[18px] shrink-0 accent-[#0795DC]"
                />
                <span className="text-[#4E5A68]">
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0A7BBF] underline underline-offset-2 hover:text-[#EC0E58]"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0A7BBF] underline underline-offset-2 hover:text-[#EC0E58]"
                  >
                    Privacy Policy
                  </Link>
                  , and allow VidyaVista and this college to contact me about this enquiry.
                </span>
              </label>
              <Err k="terms" />
              {sendError && (
                <p role="alert" className="mt-3 text-sm font-semibold text-[#C8104F]">
                  {sendError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!done && (
          <div className="flex items-center justify-between gap-3 border-t border-[#E1E7EE] bg-white px-6 py-4 sm:px-8">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => goto(step - 1)}
                className="rounded-xl border border-[#D6DDE5] bg-white px-6 py-3.5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0A7BBF]"
              >
                Back
              </button>
            ) : (
              <span />
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => validate(step) && setStep(step + 1)}
                className="vv-btn rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-9 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25 transition hover:-translate-y-0.5"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={sending}
                onClick={submit}
                className="vv-btn rounded-xl bg-[#EC0E58] px-8 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#EC0E58]/30 transition hover:-translate-y-0.5 hover:bg-[#C8104F] disabled:cursor-wait disabled:opacity-70"
              >
                {sending ? "Sending…" : "Submit enquiry"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
