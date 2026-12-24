"use client";

import Link from "next/link";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  School,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AuthShowcase from "./AuthShowcase";
import CaptchaImage from "../components/CaptchaImage";
import { API_URL } from "../lib/api";
import { DEFAULT_SITE_SETTINGS, resolveSiteSettings } from "../lib/siteSettings";
import { fetchCaptcha, portalApi, setPortalSession } from "../lib/portalApi";

function LoginPortalInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "school" ? "school" : "parent";
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";

  const [role, setRole] = useState<"parent" | "school">(initialRole);
  const [mode, setMode] = useState<"login" | "register" | "forgot">(initialMode);
  const [mobileView, setMobileView] = useState<"welcome" | "form">("welcome");

  const handleStartAuth = (targetMode: "login" | "register") => {
    setMode(targetMode);
    setMobileView("form");
    setError("");
    setInfoMsg("");
  };

  // Forgot / Reset Password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotStep, setForgotStep] = useState<"send_otp" | "verify_reset">("send_otp");
  const [showForgotPw, setShowForgotPw] = useState(false);
  const [showForgotConfirmPw, setShowForgotConfirmPw] = useState(false);
  const [forgotSendingOtp, setForgotSendingOtp] = useState(false);
  const [forgotResetting, setForgotResetting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  // Dynamic auth copy from Site Studio
  const [authCopy, setAuthCopy] = useState(DEFAULT_SITE_SETTINGS.auth);
  useEffect(() => {
    fetch(`${API_URL}/cms-pages/site-settings/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.data) setAuthCopy(resolveSiteSettings(j.data).auth);
      })
      .catch(() => {});
  }, []);

  // CAPTCHA state (used on both Login and Registration)
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaCode, setCaptchaCode] = useState("-----");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);

  // Email OTP state (used on Registration for both Parent & School Owner)
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Login fields
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Parent Registration fields
  const [parentName, setParentName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [lookingForClass, setLookingForClass] = useState("Class 1");
  const [admissionType, setAdmissionType] = useState("Boarding School");
  const [preferredCity, setPreferredCity] = useState("");
  const [preferredBoard, setPreferredBoard] = useState("CBSE");

  // School Owner Registration fields (Stage 1: Owner Profile Creation)
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [regSuccess, setRegSuccess] = useState<{ role: "parent" | "school"; email: string; name: string; schoolName?: string } | null>(null);
  const [parentFirstName, setParentFirstName] = useState("");
  const [parentLastName, setParentLastName] = useState("");
  const [schoolFirstName, setSchoolFirstName] = useState("");
  const [schoolLastName, setSchoolLastName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [designation, setDesignation] = useState("Founder / Principal");
  const [institutionName, setInstitutionName] = useState("");
  const [schoolMobile, setSchoolMobile] = useState("");
  const [schoolEmail, setSchoolEmail] = useState("");
  const [schoolPassword, setSchoolPassword] = useState("");
  const [schoolCity, setSchoolCity] = useState("");
  const [schoolState, setSchoolState] = useState("");
  const [claimProof, setClaimProof] = useState("");

  // School Autocomplete Search & Claim from Profile
  const [selectedSchoolId, setSelectedSchoolId] = useState<number | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [searchingSchools, setSearchingSchools] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Show/Hide password toggles
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showParentPw, setShowParentPw] = useState(false);
  const [showSchoolPw, setShowSchoolPw] = useState(false);

  useEffect(() => {
    const sName = searchParams.get("claim_school_name") || searchParams.get("school_name");
    const sId = searchParams.get("claim_school_id") || searchParams.get("school_id");
    const sCity = searchParams.get("city");
    const sState = searchParams.get("state");
    const reqRole = searchParams.get("role");
    const reqMode = searchParams.get("mode");

    if (reqRole === "school") setRole("school");
    else if (reqRole === "parent") setRole("parent");
    if (reqMode === "register") setMode("register");
    else if (reqMode === "login") setMode("login");

    if (sName) {
      setInstitutionName(sName);
      setRole("school");
      setMode("register");
    }
    if (sId) {
      setSelectedSchoolId(parseInt(sId, 10));
    }
    if (sCity) setSchoolCity(sCity);
    if (sState) setSchoolState(sState);
  }, [searchParams]);

  const searchReqIdRef = useRef(0);
  useEffect(() => {
    const q = institutionName.trim();
    if (selectedSchoolId || q.length < 2) {
      searchReqIdRef.current += 1;
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const reqId = ++searchReqIdRef.current;
    const timer = setTimeout(async () => {
      setSearchingSchools(true);
      try {
        const res = await portalApi(`/portal/schools-search?q=${encodeURIComponent(q)}`);
        if (reqId !== searchReqIdRef.current) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setSearchSuggestions(list);
        setShowSuggestions(true);
      } catch {
        if (reqId === searchReqIdRef.current) setSearchSuggestions([]);
      } finally {
        if (reqId === searchReqIdRef.current) setSearchingSchools(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [institutionName, selectedSchoolId]);

  const loadNewCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const c = await fetchCaptcha();
      setCaptchaToken(c.captchaToken);
      setCaptchaCode(c.captchaCode);
      setCaptchaAnswer("");
    } catch {
      setCaptchaCode("REFRESH");
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    const r = searchParams.get("role");
    if (r === "school" || r === "parent") setRole(r);
  }, [searchParams]);

  useEffect(() => {
    loadNewCaptcha();
    setOtpSent(false);
    setOtpVerified(false);
    setOtpCode("");
    setRegStep(1);
    setRegSuccess(null);
    setError("");
    setInfoMsg("");
  }, [role, mode, loadNewCaptcha]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const t = setTimeout(() => setOtpCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCountdown]);

  const activeEmail = role === "parent" ? parentEmail : schoolEmail;

  const handleSendOtp = async () => {
    setError("");
    setInfoMsg("");
    const emailToVerify = activeEmail.trim().toLowerCase();
    if (!emailToVerify || !emailToVerify.includes("@")) {
      setError("Please enter a valid email address before requesting an OTP.");
      loadNewCaptcha();
      return;
    }
    if (!captchaAnswer.trim()) {
      setError("Please enter the security code (CAPTCHA) shown below first.");
      loadNewCaptcha();
      return;
    }
    setOtpSending(true);
    try {
      const res = await portalApi("/portal/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({
          email: emailToVerify,
          purpose: role === "school" ? "school_register" : "parent_register",
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });
      setOtpSent(true);
      setOtpVerified(false);
      setOtpCountdown(60);
      setRegStep(3);
      setInfoMsg(res.message || `A 6-digit verification code has been sent to ${emailToVerify}.`);
    } catch (err: any) {
      setError(err.message || "Failed to send verification code.");
      loadNewCaptcha();
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    const emailToVerify = activeEmail.trim().toLowerCase();
    if (otpCode.trim().length !== 6) {
      setError("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await portalApi("/portal/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          email: emailToVerify,
          otpCode: otpCode.trim(),
        }),
      });
      setOtpVerified(true);
      setInfoMsg(res.message || "Email address verified successfully.");
    } catch (err: any) {
      setError(err.message || "Invalid verification code.");
    } finally {
      setOtpVerifying(false);
    }
  };

  // Forgot Password Step 1: Send OTP to Email
  const handleSendForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail || !forgotEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!captchaAnswer) {
      setError("Please enter the security CAPTCHA code.");
      return;
    }
    setError("");
    setInfoMsg("");
    setForgotSendingOtp(true);
    try {
      const res = await portalApi<{ ok: boolean; message: string; devOtpPreview?: string }>("/portal/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          purpose: "forgot_password",
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });
      setInfoMsg(res.message);
      setForgotStep("verify_reset");
      setOtpCountdown(60);
    } catch (err: any) {
      setError(err.message || "Failed to send reset code.");
      loadNewCaptcha();
    } finally {
      setForgotSendingOtp(false);
    }
  };

  // Forgot Password Step 2: Verify OTP & Reset Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotOtp || forgotOtp.trim().length !== 6) {
      setError("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    if (forgotNewPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }
    setError("");
    setForgotResetting(true);
    try {
      const res = await portalApi<{ ok: boolean; message: string }>("/portal/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          otpCode: forgotOtp.trim(),
          newPassword: forgotNewPassword,
        }),
      });
      setInfoMsg(res.message);
      setIdentifier(forgotEmail);
      setLoginPassword("");
      setMode("login");
      setForgotStep("send_otp");
      setForgotEmail("");
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
    } catch (err: any) {
      setError(err.message || "Failed to reset password.");
    } finally {
      setForgotResetting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!captchaAnswer.trim()) {
      setError("Please enter the security code (CAPTCHA) shown below.");
      loadNewCaptcha();
      return;
    }
    setLoading(true);
    try {
      const res = await portalApi("/portal/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier,
          password: loginPassword,
          role,
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });
      setPortalSession(res.token, res.user);
      if (res.user.role === "school") router.push("/school");
      else if (res.user.role === "admin") router.push("/admin");
      else router.push("/parent");
    } catch (err: any) {
      setError(err.message || "Sign in failed. Please check your credentials.");
      loadNewCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleParentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError("Please request and enter the 6-digit email verification code first.");
      return;
    }
    setLoading(true);
    try {
      const fullParentName = `${parentFirstName} ${parentLastName}`.trim() || parentName.trim();
      await portalApi("/portal/auth/parent/register", {
        method: "POST",
        body: JSON.stringify({
          firstName: parentFirstName.trim(),
          lastName: parentLastName.trim(),
          parentName: fullParentName,
          studentName,
          mobile: parentMobile,
          email: parentEmail,
          otpCode: otpCode.trim(),
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
          password: parentPassword,
          lookingForClass,
          admissionType,
          preferredCity,
          preferredBoard,
        }),
      });
      setRegSuccess({ role: "parent", email: parentEmail.trim().toLowerCase(), name: fullParentName });
      setInfoMsg("Thank you! Your email is verified. Please log in to continue.");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please verify your details.");
      loadNewCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleSchoolRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError("Please request and enter the 6-digit email verification code first.");
      return;
    }
    setLoading(true);
    try {
      const fullOwnerName = `${schoolFirstName} ${schoolLastName}`.trim() || contactPerson.trim();
      await portalApi("/portal/auth/school/register", {
        method: "POST",
        body: JSON.stringify({
          firstName: schoolFirstName.trim(),
          lastName: schoolLastName.trim(),
          contactPerson: fullOwnerName,
          designation,
          institutionName,
          schoolId: selectedSchoolId,
          claimSchoolId: selectedSchoolId,
          mobile: schoolMobile,
          email: schoolEmail,
          otpCode: otpCode.trim(),
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
          password: schoolPassword,
          city: schoolCity,
          state: schoolState,
          claimProof,
        }),
      });
      setRegSuccess({
        role: "school",
        email: schoolEmail.trim().toLowerCase(),
        name: fullOwnerName,
        schoolName: institutionName.trim(),
      });
      setInfoMsg("Thank you! Verification complete. Please log in to continue.");
    } catch (err: any) {
      setError(err.message || "Owner registration failed. Please verify your details.");
      loadNewCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const renderCaptchaBox = () => {
    const isParent = role === "parent";
    return (
      <div className={`space-y-1.5 rounded-xl border p-3.5 ${isParent ? "border-[#FEE2E8] bg-[#FFF8FA]" : "border-[#D6DDE5] bg-[#F8FAFC]"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
            <ShieldCheck className={`h-4 w-4 ${isParent ? "text-[#F43F5E]" : "text-[#0A5C91]"}`} />
            <span>{authCopy.captchaLabel || "Security Verification (CAPTCHA)"} *</span>
          </label>
          <button
            type="button"
            onClick={loadNewCaptcha}
            disabled={captchaLoading}
            className={`inline-flex items-center gap-1 text-xs font-semibold transition ${
              isParent ? "text-[#F43F5E] hover:text-[#E11D48]" : "text-[#0795DC] hover:text-[#0A5C91]"
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${captchaLoading ? "animate-spin" : ""}`} />
            <span>Refresh Code</span>
          </button>
        </div>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <CaptchaImage code={captchaCode} />
          <input
            type="text"
            required
            maxLength={6}
            value={captchaAnswer}
            onChange={(e) => setCaptchaAnswer(e.target.value)}
            placeholder="Enter code shown in image"
            className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm font-semibold tracking-wider text-[#0B2A47] focus:outline-none ${
              isParent ? "border-[#CBD5E1] focus:border-[#F43F5E]" : "border-[#CBD5E1] focus:border-[#0795DC]"
            }`}
          />
        </div>
      </div>
    );
  };

  const renderEmailOtpSection = (emailVal: string, setEmailVal: (v: string) => void, placeholder: string) => {
    const isParent = role === "parent";
    return (
      <div className={`space-y-3 rounded-xl border p-4 ${isParent ? "border-[#FEE2E8] bg-[#FFF8FA]" : "border-[#0795DC]/30 bg-[#F0F8FF]/70"}`}>
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B2A47]">
            <Mail className={`h-3.5 w-3.5 ${isParent ? "text-[#F43F5E]" : "text-[#0A5C91]"}`} />
            <span>Official Email Address (Verification Required) *</span>
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="email"
              required
              value={emailVal}
              onChange={(e) => {
                setEmailVal(e.target.value);
                setOtpVerified(false);
              }}
              placeholder={placeholder}
              className={`h-11 flex-1 rounded-xl border bg-white px-3.5 text-sm text-[#0B2A47] focus:outline-none ${
                isParent ? "border-[#CBD5E1] focus:border-[#F43F5E]" : "border-[#CBD5E1] focus:border-[#0A5C91]"
              }`}
            />
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={otpSending || otpCountdown > 0}
              className={`vv-btn inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-sm transition disabled:opacity-60 ${
                isParent ? "bg-[#F43F5E] hover:bg-[#E11D48]" : "bg-[#0A5C91] hover:bg-[#0795DC]"
              }`}
            >
              <Mail className="h-4 w-4" />
              <span>
                {otpSending
                  ? "Sending OTP..."
                  : otpCountdown > 0
                    ? `Resend in ${otpCountdown}s`
                    : otpSent
                      ? "Resend OTP"
                      : "Send Email OTP"}
              </span>
            </button>
          </div>
          <p className="mt-1 text-xs text-[#4E5A68]">
            First enter the security code (CAPTCHA) above, then click <strong>Send Email OTP</strong> to receive a 6-digit verification code.
          </p>
        </div>

        {otpSent && (
          <div className="vv-pop pt-1">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#0B2A47]">
              Enter 6-Digit Email Verification Code *
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setOtpVerified(false);
                }}
                placeholder="Enter 6-digit OTP"
                className={`h-11 flex-1 rounded-xl border bg-white px-3.5 font-mono text-base font-bold tracking-[0.25em] text-[#0B2A47] focus:outline-none ${
                  isParent ? "border-[#F43F5E]" : "border-[#0795DC]"
                }`}
              />
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={otpVerifying || otpVerified}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition ${
                  otpVerified
                    ? "bg-emerald-600 text-white"
                    : isParent
                      ? "border border-[#F43F5E] bg-white text-[#F43F5E] hover:bg-[#F43F5E] hover:text-white"
                      : "border border-[#0A5C91] bg-white text-[#0A5C91] hover:bg-[#0A5C91] hover:text-white"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{otpVerified ? "Email Verified" : otpVerifying ? "Verifying..." : "Verify Code"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white lg:bg-[#F4F7FA] text-[#12304A]">
      {/* Desktop Navbar */}
      <div className="hidden lg:block">
        <Navbar />
      </div>

      {/* Mobile Top Header on Login: Corner Back Arrow + Logo + Role Pill */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => {
            if (mobileView === "form") {
              setMobileView("welcome");
            } else if (typeof window !== "undefined" && window.history.length > 1) {
              router.back();
            } else {
              router.push("/");
            }
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#0B2A47] shadow-sm transition hover:bg-slate-100 active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <Link href="/" className="flex items-center" aria-label="VidyaVista home">
          <img
            src="/logo.png"
            alt="VidyaVista - Discover | Learn | Grow"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
            role === "school"
              ? "border border-sky-100 bg-sky-50 text-[#0A5C91]"
              : "border border-rose-100 bg-rose-50 text-[#EC0E58]"
          }`}
        >
          {role === "school" ? "School" : "Parent"}
        </span>
      </div>

      <main className="w-full p-0 lg:mx-auto lg:max-w-6xl lg:px-6 lg:py-12">
        <div className="vv-rise grid w-full min-h-[calc(100vh-60px)] lg:min-h-0 grid-cols-1 overflow-hidden rounded-none border-0 bg-white shadow-none lg:grid-cols-2 lg:rounded-[2rem] lg:border lg:border-[#E2E8F0] lg:shadow-2xl lg:shadow-[#0B2A47]/8">
          {/* Left Column: Animated Showcase & Carousel */}
          {/* On Mobile: Visible when mobileView === 'welcome', hidden when mobileView === 'form' */}
          <div className={`${mobileView === "welcome" ? "flex" : "hidden"} w-full flex-col lg:flex`}>
            <AuthShowcase role={role} onStartAuth={handleStartAuth} />
          </div>

          {/* Right Column: Auth Card */}
          {/* On Mobile: Visible when mobileView === 'form', hidden when mobileView === 'welcome' */}
          <div className={`${mobileView === "form" ? "flex" : "hidden"} w-full flex-col justify-between bg-white p-5 sm:p-8 lg:flex lg:p-10`}>
            <div>
              {/* Mobile Back Button inside form view */}
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileView("welcome")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-bold text-[#5C6A7B] shadow-sm transition hover:text-[#0B2A47] active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Overview</span>
                </button>
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${role === "parent" ? "text-[#F43F5E]" : "text-[#1F6FD1]"}`}>
                  {role === "school" ? "Institution Portal" : "Parent Portal"}
                </span>
              </div>

              {/* Back to Home Button (Desktop & Mobile) */}
              <div className="mb-4 flex items-center justify-between">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-bold text-[#0A5C91] shadow-xs transition hover:border-[#0A5C91] hover:bg-[#EAF6FD]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Home</span>
                </Link>
              </div>

              {/* Dynamic Portal Heading & Subtitle */}
              <div className="mb-5">
                <h1 className="text-xl sm:text-2xl font-black text-[#0B2A47]">
                  {role === "school"
                    ? mode === "register"
                      ? authCopy.schoolRegisterTitle
                      : authCopy.schoolLoginTitle
                    : mode === "register"
                      ? authCopy.parentRegisterTitle
                      : authCopy.parentLoginTitle}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[#5C6A7B]">
                  {role === "school"
                    ? mode === "register"
                      ? authCopy.schoolRegisterSubtitle
                      : authCopy.schoolLoginSubtitle
                    : mode === "register"
                      ? authCopy.parentRegisterSubtitle
                      : authCopy.parentLoginSubtitle}
                </p>
              </div>

              {/* Mode Tabs: Sign In vs Register vs Forgot (Exclusively for designated role, no role switcher) */}
              <div className="flex border-b border-[#E2E8F0] mb-6">
                <button
                  type="button"
                  onClick={() => { setMode("login"); setError(""); setInfoMsg(""); }}
                  className={`flex-1 border-b-2 pb-3.5 text-sm sm:text-base font-bold transition ${
                    mode === "login"
                      ? role === "parent"
                        ? "border-[#F43F5E] text-[#0B2A47]"
                        : "border-[#1F6FD1] text-[#0B2A47]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2A47]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("register"); setError(""); setInfoMsg(""); }}
                  className={`flex-1 border-b-2 pb-3.5 text-sm sm:text-base font-bold transition ${
                    mode === "register"
                      ? role === "parent"
                        ? "border-[#F43F5E] text-[#0B2A47]"
                        : "border-[#1F6FD1] text-[#0B2A47]"
                      : "border-transparent text-[#64748B] hover:text-[#0B2A47]"
                  }`}
                >
                  {role === "school" ? "Register school owner" : "Create account"}
                </button>
                {mode === "forgot" && (
                  <button
                    type="button"
                    className={`flex-1 border-b-2 pb-3.5 text-sm sm:text-base font-bold ${
                      role === "parent" ? "border-[#F43F5E] text-[#0B2A47]" : "border-[#1F6FD1] text-[#0B2A47]"
                    }`}
                  >
                    Reset Password
                  </button>
                )}
              </div>

              {error && (
                <div className="vv-pop mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                  {error}
                </div>
              )}

              {infoMsg && (
                <div className="vv-pop mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                  {infoMsg}
                </div>
              )}

            {/* 1. SIGN IN FORM (WITH CAPTCHA) */}
            {mode === "login" && (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                    <Mail className={`h-3.5 w-3.5 ${role === "parent" ? "text-[#F43F5E]" : "text-[#0A5C91]"}`} />
                    <span>Registered Mobile Number or Email Address *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={role === "school" ? "e.g. 9876543210 or principal@school.edu.in" : "e.g. 9876543210 or parent@gmail.com"}
                    className={`h-11 w-full rounded-xl border border-[#CBD5E1] px-4 text-sm text-[#0B2A47] focus:outline-none ${role === "parent" ? "focus:border-[#F43F5E]" : "focus:border-[#0A5C91]"}`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                    <Lock className={`h-3.5 w-3.5 ${role === "parent" ? "text-[#F43F5E]" : "text-[#0A5C91]"}`} />
                    <span>Password *</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPw ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-xl border border-[#CBD5E1] px-4 pr-11 text-sm text-[#0B2A47] focus:border-[#0795DC] focus:outline-none"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowLoginPw(!showLoginPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8896A6] hover:text-[#0A5C91]"
                      aria-label={showLoginPw ? "Hide password" : "Show password"}
                    >
                      {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <div className="flex justify-end pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setInfoMsg("");
                        setForgotEmail(identifier.includes("@") ? identifier : "");
                        setForgotStep("send_otp");
                        setMode("forgot");
                        loadNewCaptcha();
                      }}
                      className={`text-xs font-bold transition hover:underline ${role === "parent" ? "text-[#F43F5E] hover:text-[#E11D48]" : "text-[#0A5C91] hover:text-[#0795DC]"}`}
                    >
                      Forgot Password?
                    </button>
                  </div>
                </div>

                {renderCaptchaBox()}

                <button
                  type="submit"
                  disabled={loading}
                  className={`vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-md transition disabled:opacity-60 ${
                    role === "parent"
                      ? "bg-gradient-to-r from-[#F43F5E] to-[#FB7185] shadow-[#F43F5E]/25 hover:brightness-105"
                      : "bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] shadow-[#0B2A47]/25 hover:brightness-105"
                  }`}
                >
                  <span>{loading ? "Signing In..." : role === "school" ? "Sign In to Institution Portal" : "Sign In to Parent Portal"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* FORGOT & RESET PASSWORD FORM */}
            {mode === "forgot" && (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl bg-gradient-to-r from-[#F0F9FF] to-[#E6F4FC] p-4 border border-[#BAE6FD]">
                  <h3 className="text-base font-extrabold text-[#0B2A47]">
                    {forgotStep === "send_otp" ? "Forgot Your Password?" : "Create New Password"}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">
                    {forgotStep === "send_otp"
                      ? "Enter your registered email address below. We will send you a 6-digit verification code to reset your password."
                      : `Enter the 6-digit code sent to ${forgotEmail} and set your new password.`}
                  </p>
                </div>

                {forgotStep === "send_otp" ? (
                  <form onSubmit={handleSendForgotOtp} className="space-y-4">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        <Mail className="h-3.5 w-3.5 text-[#0A5C91]" />
                        <span>Registered Email Address *</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder={role === "school" ? "school@institution.edu" : "parent@example.com"}
                        className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm text-[#0B2A47] focus:border-[#0795DC] focus:outline-none"
                      />
                    </div>

                    {renderCaptchaBox()}

                    <button
                      type="submit"
                      disabled={forgotSendingOtp}
                      className={`vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-md transition disabled:opacity-60 ${
                        role === "parent"
                          ? "bg-gradient-to-r from-[#F43F5E] to-[#FB7185] shadow-[#F43F5E]/25 hover:brightness-105"
                          : "bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] shadow-[#0B2A47]/25 hover:brightness-105"
                      }`}
                    >
                      <Mail className="h-4 w-4" />
                      <span>{forgotSendingOtp ? "Sending Reset Code..." : "Send Reset Code (Email OTP)"}</span>
                    </button>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => { setMode("login"); setError(""); setInfoMsg(""); }}
                        className="text-xs font-bold text-[#0A5C91] hover:underline"
                      >
                        &larr; Remember your password? Back to Sign In
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          <KeyRound className="h-3.5 w-3.5 text-[#0A5C91]" />
                          <span>6-Digit Verification Code *</span>
                        </label>
                        <button
                          type="button"
                          onClick={handleSendForgotOtp}
                          disabled={forgotSendingOtp || otpCountdown > 0}
                          className="text-xs font-bold text-[#0795DC] hover:underline disabled:opacity-50"
                        >
                          {otpCountdown > 0 ? `Resend code in ${otpCountdown}s` : "Resend Code"}
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="123456"
                        className="h-11 w-full rounded-xl border border-[#0795DC] bg-white px-4 font-mono text-base font-bold tracking-[0.25em] text-[#0B2A47] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        <Lock className="h-3.5 w-3.5 text-[#0A5C91]" />
                        <span>New Password (Min. 6 characters) *</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showForgotPw ? "text" : "password"}
                          required
                          minLength={6}
                          value={forgotNewPassword}
                          onChange={(e) => setForgotNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-4 pr-11 text-sm text-[#0B2A47] focus:border-[#0795DC] focus:outline-none"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowForgotPw(!showForgotPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8896A6] hover:text-[#0A5C91]"
                        >
                          {showForgotPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        <Lock className="h-3.5 w-3.5 text-[#0A5C91]" />
                        <span>Confirm New Password *</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showForgotConfirmPw ? "text" : "password"}
                          required
                          minLength={6}
                          value={forgotConfirmPassword}
                          onChange={(e) => setForgotConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-4 pr-11 text-sm text-[#0B2A47] focus:border-[#0795DC] focus:outline-none"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowForgotConfirmPw(!showForgotConfirmPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8896A6] hover:text-[#0A5C91]"
                        >
                          {showForgotConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={forgotResetting}
                      className={`vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-md transition disabled:opacity-60 ${
                        role === "parent"
                          ? "bg-gradient-to-r from-[#F43F5E] to-[#FB7185] shadow-[#F43F5E]/25 hover:brightness-105"
                          : "bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] shadow-[#0B2A47]/25 hover:brightness-105"
                      }`}
                    >
                      <span>{forgotResetting ? "Updating Password..." : "Reset & Update Password"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <div className="flex items-center justify-between pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => { setForgotStep("send_otp"); setError(""); }}
                        className="font-bold text-[#64748B] hover:text-[#0B2A47]"
                      >
                        &larr; Change Email Address
                      </button>
                      <button
                        type="button"
                        onClick={() => { setMode("login"); setError(""); setInfoMsg(""); }}
                        className="font-bold text-[#0A5C91] hover:underline"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 2. PARENT REGISTRATION FORM (WITH EMAIL OTP & CAPTCHA) */}
                        {/* THANK YOU / VERIFICATION COMPLETE SCREEN (NO AUTO-OPEN DASHBOARD) */}
            {mode === "register" && regSuccess && (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-[#0B2A47]">
                    Thank You! Verification Complete
                  </h3>
                  <p className="mt-2 text-sm text-[#334155] leading-relaxed">
                    Your email <strong>{regSuccess.email}</strong> has been verified successfully.
                    We have also sent a confirmation email with your login link.
                  </p>
                  {regSuccess.role === "school" && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 font-semibold">
                      Your School Owner Profile ({regSuccess.schoolName || "Your School"}) has been sent to the VidyaVista Administrator for review &amp; approval.
                      Please log in below to check your status.
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier(regSuccess.email);
                    setLoginPassword("");
                    setRegSuccess(null);
                    setRegStep(1);
                    setMode("login");
                  }}
                  className="vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] px-6 text-sm font-bold text-white shadow-lg transition hover:brightness-105"
                >
                  <span>Log In to Your Account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* 2. PARENT REGISTRATION 3-STEP WIZARD */}
            {mode === "register" && role === "parent" && !regSuccess && (
              <form onSubmit={handleParentRegister} className="mt-6 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                  {[
                    [1, "1. Personal Details"],
                    [2, "2. Email & Captcha"],
                    [3, "3. Email OTP"],
                  ].map(([n, lbl]) => (
                    <div
                      key={String(n)}
                      className={`rounded-xl border px-2 py-2 ${
                        regStep === n
                          ? "border-[#F43F5E] bg-[#FFF1F2] text-[#BE123C]"
                          : regStep > (n as number)
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                      }`}
                    >
                      {lbl}
                    </div>
                  ))}
                </div>

                {regStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          First Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={parentFirstName}
                          onChange={(e) => {
                            setParentFirstName(e.target.value);
                            setParentName(`${e.target.value} ${parentLastName}`.trim());
                          }}
                          placeholder="e.g. Ananya"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={parentLastName}
                          onChange={(e) => {
                            setParentLastName(e.target.value);
                            setParentName(`${parentFirstName} ${e.target.value}`.trim());
                          }}
                          placeholder="e.g. Sharma"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Student / Child Name
                        </label>
                        <input
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          <KeyRound className="h-3.5 w-3.5 text-[#F43F5E]" />
                          <span>Create Password (Min 6 chars) *</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showParentPw ? "text" : "password"}
                            required
                            minLength={6}
                            value={parentPassword}
                            onChange={(e) => setParentPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 pr-11 text-sm"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowParentPw(!showParentPw)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8896A6] hover:text-[#0A5C91]"
                          >
                            {showParentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Admission Class
                        </label>
                        <select
                          value={lookingForClass}
                          onChange={(e) => setLookingForClass(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
                        >
                          {["Nursery", "LKG", "UKG", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"].map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          School Type
                        </label>
                        <select
                          value={admissionType}
                          onChange={(e) => setAdmissionType(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
                        >
                          <option value="Boarding School">Boarding School</option>
                          <option value="Day">Day School</option>
                          <option value="Engineering">Engineering Colleges</option>
                          <option value="Management">Management Colleges</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Preferred City
                        </label>
                        <input
                          type="text"
                          value={preferredCity}
                          onChange={(e) => setPreferredCity(e.target.value)}
                          placeholder="e.g. Dehradun, Pune"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        if (parentFirstName.trim().length < 2) return setError("Please enter your first name.");
                        if (parentPassword.length < 6) return setError("Password must be at least 6 characters.");
                        setRegStep(2);
                      }}
                      className="vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#FB7185] px-6 text-sm font-bold text-white shadow-lg"
                    >
                      <span>Next: Contact, Email &amp; Captcha</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {regStep === 2 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          10-Digit Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={parentMobile}
                          onChange={(e) => setParentMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="9876543210"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={parentEmail}
                          onChange={(e) => setParentEmail(e.target.value)}
                          placeholder="parent@gmail.com"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    {renderCaptchaBox()}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => { setError(""); setRegStep(1); }}
                        className="h-11 rounded-xl border border-[#CBD5E1] px-4 text-sm font-bold text-[#475569] hover:bg-[#F8FAFC]"
                      >
                        &larr; Back
                      </button>
                      <button
                        type="button"
                        disabled={otpSending}
                        onClick={() => {
                          setError("");
                          if (!/^[6-9]\d{9}$/.test(parentMobile)) return setError("Please enter a valid 10-digit mobile number.");
                          handleSendOtp();
                        }}
                        className="vv-btn inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#FB7185] px-6 text-sm font-bold text-white shadow-lg disabled:opacity-60"
                      >
                        <span>{otpSending ? "Sending OTP..." : "Next: Send Email OTP"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {regStep === 3 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#FEE2E8] bg-[#FFF8FA] p-4 text-xs text-[#4E5A68]">
                      We sent a 6-digit verification OTP to <strong className="text-[#0B2A47]">{parentEmail}</strong>. Enter it below to complete verification.
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        Enter 6-Digit Email OTP *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="h-12 w-full rounded-xl border-2 border-[#F43F5E]/40 px-4 text-center text-xl font-extrabold tracking-[0.5em] text-[#0B2A47]"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <button type="button" onClick={() => setRegStep(2)} className="font-bold text-[#64748B] hover:underline">
                        &larr; Change Email
                      </button>
                      <button
                        type="button"
                        disabled={otpSending || otpCountdown > 0}
                        onClick={handleSendOtp}
                        className="font-bold text-[#F43F5E] hover:underline disabled:opacity-50"
                      >
                        {otpCountdown > 0 ? `Resend OTP in ${otpCountdown}s` : "Resend OTP"}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || otpCode.trim().length !== 6}
                      className="vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#FB7185] px-6 text-sm font-bold text-white shadow-lg disabled:opacity-60"
                    >
                      <span>{loading ? "Verifying & Creating Account..." : "Verify OTP & Complete Registration"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </form>
            )}

            {/* 3. SCHOOL OWNER REGISTRATION 3-STEP WIZARD */}
            {mode === "register" && role === "school" && !regSuccess && (
              <form onSubmit={handleSchoolRegister} className="mt-6 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                  {[
                    [1, "1. Name & School"],
                    [2, "2. Contact & Captcha"],
                    [3, "3. Email OTP"],
                  ].map(([n, lbl]) => (
                    <div
                      key={String(n)}
                      className={`rounded-xl border px-2 py-2 ${
                        regStep === n
                          ? "border-[#0A5C91] bg-[#EEF6FC] text-[#0A5C91]"
                          : regStep > (n as number)
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                      }`}
                    >
                      {lbl}
                    </div>
                  ))}
                </div>

                {regStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          First Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={schoolFirstName}
                          onChange={(e) => {
                            setSchoolFirstName(e.target.value);
                            setContactPerson(`${e.target.value} ${schoolLastName}`.trim());
                          }}
                          placeholder="e.g. Ramesh"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={schoolLastName}
                          onChange={(e) => {
                            setSchoolLastName(e.target.value);
                            setContactPerson(`${schoolFirstName} ${e.target.value}`.trim());
                          }}
                          placeholder="e.g. Verma"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="relative">
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Institution / Trust / School Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={institutionName}
                          onChange={(e) => {
                            setInstitutionName(e.target.value);
                            if (selectedSchoolId) setSelectedSchoolId(null);
                          }}
                          onFocus={() => searchSuggestions.length > 0 && setShowSuggestions(true)}
                          placeholder="Type to search existing school..."
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                        {showSuggestions && (searchingSchools || searchSuggestions.length > 0 || institutionName.trim().length >= 2) && (
                          <div className="absolute left-0 right-0 top-[72px] z-30 max-h-56 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-xl">
                            {searchSuggestions.map((sc) => (
                              <button
                                key={`${sc.schoolId || sc.id}-${sc.slug || sc.name}`}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  searchReqIdRef.current += 1;
                                  setInstitutionName(sc.name);
                                  setSelectedSchoolId(sc.schoolId || sc.id);
                                  if (sc.city) setSchoolCity(sc.city);
                                  if (sc.state) setSchoolState(sc.state || "");
                                  setSearchSuggestions([]);
                                  setShowSuggestions(false);
                                }}
                                className="flex w-full items-start justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-[#E1F1FA]"
                              >
                                <div>
                                  <p className="font-bold text-[#0B2A47]">{sc.name}</p>
                                  <p className="text-[11px] text-[#5C6A7B]">
                                    {[sc.area, sc.city, sc.board].filter(Boolean).join(" • ")}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded bg-[#EAF6FD] px-2 py-0.5 text-[10px] font-extrabold text-[#0A5C91]">
                                  Select &amp; Claim
                                </span>
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setShowSuggestions(false)}
                              className="mt-1 block w-full rounded-lg border-t border-[#E1E7EE] px-2.5 py-2 text-center text-[11px] font-bold text-[#0795DC] hover:bg-[#F3F9FD]"
                            >
                              + Register as New School
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Designation / Role *
                        </label>
                        <input
                          type="text"
                          required
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="e.g. Founder / Principal"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    {selectedSchoolId && (
                      <div className="flex items-center justify-between rounded-xl border border-[#9ED8F5] bg-[#EAF6FD] px-4 py-2.5 text-xs text-[#0A5C91]">
                        <span>Claiming existing listing: <strong>{institutionName}</strong></span>
                        <button type="button" onClick={() => setSelectedSchoolId(null)} className="font-bold underline">Change</button>
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={schoolCity}
                          onChange={(e) => setSchoolCity(e.target.value)}
                          placeholder="e.g. Dehradun"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          State
                        </label>
                        <input
                          type="text"
                          value={schoolState}
                          onChange={(e) => setSchoolState(e.target.value)}
                          placeholder="e.g. Uttarakhand"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Create Password *
                        </label>
                        <div className="relative">
                          <input
                            type={showSchoolPw ? "text" : "password"}
                            required
                            minLength={6}
                            value={schoolPassword}
                            onChange={(e) => setSchoolPassword(e.target.value)}
                            placeholder="Min 6 characters"
                            className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 pr-11 text-sm"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowSchoolPw(!showSchoolPw)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8896A6] hover:text-[#0A5C91]"
                          >
                            {showSchoolPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        Affiliation Number / Verification Reference (Optional)
                      </label>
                      <input
                        type="text"
                        value={claimProof}
                        onChange={(e) => setClaimProof(e.target.value)}
                        placeholder="e.g. CBSE Affiliation No. 3530012 or Trust Registration"
                        className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        if (schoolFirstName.trim().length < 2) return setError("Please enter your first name.");
                        if (institutionName.trim().length < 2) return setError("Please enter your school / institution name.");
                        if (schoolCity.trim().length < 2) return setError("Please enter your school city.");
                        if (schoolPassword.length < 6) return setError("Password must be at least 6 characters.");
                        setRegStep(2);
                      }}
                      className="vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] px-6 text-sm font-bold text-white shadow-lg"
                    >
                      <span>Next: Mobile, Email &amp; Captcha</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {regStep === 2 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          10-Digit Official Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={schoolMobile}
                          onChange={(e) => setSchoolMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="9876543210"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                          Official Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={schoolEmail}
                          onChange={(e) => setSchoolEmail(e.target.value)}
                          placeholder="principal@school.edu.in"
                          className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3.5 text-sm"
                        />
                      </div>
                    </div>

                    {renderCaptchaBox()}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => { setError(""); setRegStep(1); }}
                        className="h-11 rounded-xl border border-[#CBD5E1] px-4 text-sm font-bold text-[#475569] hover:bg-[#F8FAFC]"
                      >
                        &larr; Back
                      </button>
                      <button
                        type="button"
                        disabled={otpSending}
                        onClick={() => {
                          setError("");
                          if (!/^[6-9]\d{9}$/.test(schoolMobile)) return setError("Please enter a valid 10-digit official mobile number.");
                          handleSendOtp();
                        }}
                        className="vv-btn inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] px-6 text-sm font-bold text-white shadow-lg disabled:opacity-60"
                      >
                        <span>{otpSending ? "Sending Verification OTP..." : "Next: Send Email OTP"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {regStep === 3 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#0795DC]/30 bg-[#F0F8FF] p-4 text-xs text-[#12304A]">
                      A 6-digit verification OTP has been sent to <strong>{schoolEmail}</strong>. Enter the OTP below to verify your email and submit your School Owner Profile for Admin approval.
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4E5A68]">
                        Enter 6-Digit Email OTP *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="h-12 w-full rounded-xl border-2 border-[#0A5C91]/40 px-4 text-center text-xl font-extrabold tracking-[0.5em] text-[#0B2A47]"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <button type="button" onClick={() => setRegStep(2)} className="font-bold text-[#64748B] hover:underline">
                        &larr; Change Email / Mobile
                      </button>
                      <button
                        type="button"
                        disabled={otpSending || otpCountdown > 0}
                        onClick={handleSendOtp}
                        className="font-bold text-[#0A5C91] hover:underline disabled:opacity-50"
                      >
                        {otpCountdown > 0 ? `Resend OTP in ${otpCountdown}s` : "Resend OTP"}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || otpCode.trim().length !== 6}
                      className="vv-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0A5C91] px-6 text-sm font-bold text-white shadow-lg disabled:opacity-60"
                    >
                      <span>{loading ? "Verifying OTP & Submitting..." : "Verify OTP & Complete Registration"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </form>
            )}
            </div>

            {/* Note at bottom of right card */}
            <div className="mt-8 pt-4 border-t border-[#F1F5F9] flex items-center gap-2 text-xs text-[#64748B]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#14915A]" />
              <span>Your details are encrypted and never shared with unauthorized parties.</span>
            </div>
          </div>
        </div>
      </main>

            {/* Sleek Short 1-Line Footer (removes huge footer as requested) */}
      <footer className="hidden lg:block py-6 text-center text-xs font-semibold text-slate-500">
        <p>
          &copy; {new Date().getFullYear()} VidyaVista. All rights reserved. &middot;{" "}
          <Link href="/about" className="hover:underline hover:text-slate-700">About Us</Link> &middot;{" "}
          <Link href="/schools" className="hover:underline hover:text-slate-700">Explore Schools</Link> &middot;{" "}
          <Link href="/compare" className="hover:underline hover:text-slate-700">Compare</Link>
        </p>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F7FA] p-12 text-center font-semibold text-[#0A5C91]">Loading VidyaVista Portal...</div>}>
      <LoginPortalInner />
    </Suspense>
  );
}
