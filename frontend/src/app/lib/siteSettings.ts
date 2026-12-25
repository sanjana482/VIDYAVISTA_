export interface CounsellingFieldCfg {
  key: string;
  label: string;
  placeholder: string;
  helperText?: string;
  required: boolean;
  visible: boolean;
  options: string[];
}

export interface SiteSettings {
  siteIdentity: {
    siteName: string;
    domainName?: string;
    favicon: string;
    faviconVersion: string;
    appleIcon: string;
    pwaIcon: string;
    logoLight: string;
    logoDark: string;
    footerLogo?: string;
    ogImage: string;
    themeColor: string;
  };
  basicSettings?: {
    domainName: string;
    gstPercent: number;
    boardingPhone: string;
    dayPhone: string;
    playPhone: string;
    engineeringPhone: string;
    managementPhone: string;
    listingCallNumber: string;
    listingWhatsappNumber: string;
  };
  emailSettings?: {
    toEmail: string;
    fromEmail: string;
    leadEmail: string;
  };
  socialMedia?: {
    facebook: string;
    instagram: string;
    youtube: string;
    linkedin: string;
    x: string;
  };
  uiLabels: { key: string; text: string }[];
  counsellingModal: {
    badge: string;
    title: string;
    subtitle: string;
    headerColor1: string;
    headerColor2: string;
    buttonText: string;
    buttonColor: string;
    privacyNote: string;
    privacyLink: string;
    successTitle: string;
    successMessage: string;
    mobileError: string;
    notifyEmail: string;
    notifyWhatsapp: string;
    enableHoneypot: boolean;
    cityChips: string[];
    fields: CounsellingFieldCfg[];
  };
  badges: {
    featuredText: string;
    featuredBg: string;
    featuredColor: string;
    openText: string;
    openBg: string;
    openColor: string;
    soonText: string;
    soonBg: string;
    soonColor: string;
    closingText: string;
    closingBg: string;
    closingColor: string;
    closedText: string;
    closedBg: string;
    closedColor: string;
  };
  profile: {
    maskContacts: boolean;
    maskLabel: string;
    aboutHeadingPrefix: string;
    goodToKnowLabel: string;
    sourceLabel: string;
    facilitiesHeading: string;
    facilitiesSubtitle: string;
    admissionHeading: string;
    contactHeading: string;
    photosHeading: string;
    faqsHeadingPrefix: string;
    similarHeading: string;
    showReviews: boolean;
    reviewsHeading: string;
  };
  auth: {
    parentLoginTitle: string;
    parentLoginSubtitle: string;
    parentRegisterTitle: string;
    parentRegisterSubtitle: string;
    schoolLoginTitle: string;
    schoolLoginSubtitle: string;
    schoolRegisterTitle: string;
    schoolRegisterSubtitle: string;
    captchaLabel: string;
    loginButton: string;
    registerButton: string;
  };
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteIdentity: {
    siteName: "VidyaVista",
    domainName: "VidyaVista",
    favicon: "",
    faviconVersion: "1",
    appleIcon: "",
    pwaIcon: "",
    logoLight: "/logo.png",
    logoDark: "/logo.png",
    footerLogo: "/logo.png",
    ogImage: "/logo.png",
    themeColor: "#0A5C91",
  },
  basicSettings: {
    domainName: "VidyaVista",
    gstPercent: 18,
    boardingPhone: "+91 88289 12891",
    dayPhone: "+91 88289 12891",
    playPhone: "+91 88289 12891",
    engineeringPhone: "+91 88289 12891",
    managementPhone: "+91 88289 12891",
    listingCallNumber: "+91 88289 12891",
    listingWhatsappNumber: "918828912891",
  },
  emailSettings: {
    toEmail: "hello@vidyavista.in",
    fromEmail: "noreply@vidyavista.in",
    leadEmail: "leads@vidyavista.in",
  },
  socialMedia: {
    facebook: "",
    instagram: "",
    youtube: "",
    linkedin: "",
    x: "",
  },
  uiLabels: [
    { key: "back_to_top", text: "Back to top ↑" },
    { key: "open_full_list", text: "Open the full list" },
    { key: "jump_to", text: "Jump to" },
    { key: "view_schools", text: "View schools" },
    { key: "read_more", text: "Read more ↓" },
    { key: "show_less", text: "Show less ↑" },
    { key: "session_updated_badge", text: "Updated for 2027-28 Session" },
  ],
  counsellingModal: {
    badge: "100% Free School Counselling",
    title: "Talk to an Admission Counsellor",
    subtitle: "Share a few quick details to get free guidance on schools, fees, admission dates & campus visits.",
    headerColor1: "#091E33",
    headerColor2: "#0795DC",
    buttonText: "Request Free Callback →",
    buttonColor: "#0A5C91",
    privacyNote: "100% Privacy Guarantee · We never spam.",
    privacyLink: "/privacy-policy",
    successTitle: "Callback Requested!",
    successMessage: "Thank you! Our expert school counsellor will call you shortly.",
    mobileError: "Please enter a valid 10-digit Indian mobile number (starts with 6-9).",
    notifyEmail: "",
    notifyWhatsapp: "",
    enableHoneypot: true,
    cityChips: ["Indore", "Bhopal", "Delhi NCR", "Mumbai", "Pune", "Bengaluru", "Hyderabad", "Jaipur"],
    fields: [
      { key: "name", label: "Your Name *", placeholder: "e.g. Rajesh Kumar", helperText: "", required: true, visible: true, options: [] },
      { key: "mobile", label: "10-digit mobile number *", placeholder: "9876543210", helperText: "Our counsellor will call you on this number", required: true, visible: true, options: [] },
      { key: "childClass", label: "Admission for class", placeholder: "", required: false, visible: true, options: ["Toddler / Pre-Nursery", "Nursery", "LKG", "UKG", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"] },
      { key: "board", label: "Preferred board", placeholder: "", required: false, visible: true, options: ["Any / Not Sure", "CBSE", "ICSE", "IB", "State Board", "Cambridge"] },
      { key: "city", label: "City / Location preferred", placeholder: "e.g. Pune, Bengaluru, Dehradun", helperText: "", required: false, visible: true, options: [] },
      { key: "notes", label: "Any specific requirement? (optional)", placeholder: "Budget, hostel preference, sports, etc.", helperText: "", required: false, visible: true, options: [] },
    ],
  },
  badges: {
    featuredText: "Featured",
    featuredBg: "#EC0E58",
    featuredColor: "#FFFFFF",
    openText: "Admission Now",
    openBg: "#E4F7EC",
    openColor: "#0F7A3D",
    soonText: "Beginning Soon",
    soonBg: "#E1F1FA",
    soonColor: "#0A5C91",
    closingText: "Closing Soon",
    closingBg: "#FFF3DC",
    closingColor: "#B26A00",
    closedText: "Admissions Closed",
    closedBg: "#FDE8EF",
    closedColor: "#C8104F",
  },
  profile: {
    maskContacts: true,
    maskLabel: "Masked for privacy — Enquire or click to reveal",
    aboutHeadingPrefix: "About",
    goodToKnowLabel: "Good to know:",
    sourceLabel: "Source:",
    facilitiesHeading: "Facilities",
    facilitiesSubtitle: "Campus infrastructure, sports and academic amenities",
    admissionHeading: "Admission process 2027-28",
    contactHeading: "Contact & location",
    photosHeading: "School photos",
    faqsHeadingPrefix: "FAQs about",
    similarHeading: "Similar schools you may like",
    showReviews: true,
    reviewsHeading: "Parent reviews & ratings",
  },
  auth: {
    parentLoginTitle: "Parent & Student Sign In",
    parentLoginSubtitle: "Sign in to view shortlisted schools, enquiries and counselling updates.",
    parentRegisterTitle: "Create Parent Account",
    parentRegisterSubtitle: "Save schools, compare fees and get free admission guidance.",
    schoolLoginTitle: "School Owner Sign In",
    schoolLoginSubtitle: "Manage your school profile, photos, fees and parent enquiries.",
    schoolRegisterTitle: "Register Your School",
    schoolRegisterSubtitle: "Claim or list your school on VidyaVista to reach parents across India.",
    captchaLabel: "Security Verification (Enter code shown in image)",
    loginButton: "Sign In",
    registerButton: "Create Account",
  },
};

export function resolveSiteSettings(raw: any): SiteSettings {
  const sec = raw && typeof raw === "object" ? (raw.sections && !Array.isArray(raw.sections) ? raw.sections : raw) : {};
  // Preserve saved UI labels while appending any newly introduced defaults (like session_updated_badge)
  const savedLabels: { key: string; text: string }[] =
    Array.isArray(sec.uiLabels) && sec.uiLabels.length > 0 ? sec.uiLabels : [];
  const mergedUiLabels =
    savedLabels.length > 0
      ? [
          ...savedLabels,
          ...DEFAULT_SITE_SETTINGS.uiLabels.filter(
            (def) => !savedLabels.some((item) => item.key === def.key)
          ),
        ]
      : DEFAULT_SITE_SETTINGS.uiLabels;

  return {
    siteIdentity: { ...DEFAULT_SITE_SETTINGS.siteIdentity, ...(sec.siteIdentity || {}) },
    basicSettings: { ...DEFAULT_SITE_SETTINGS.basicSettings!, ...(sec.basicSettings || {}) },
    emailSettings: { ...DEFAULT_SITE_SETTINGS.emailSettings!, ...(sec.emailSettings || {}) },
    socialMedia: { ...DEFAULT_SITE_SETTINGS.socialMedia!, ...(sec.socialMedia || {}) },
    uiLabels: mergedUiLabels,
    counsellingModal: { ...DEFAULT_SITE_SETTINGS.counsellingModal, ...(sec.counsellingModal || {}) },
    badges: { ...DEFAULT_SITE_SETTINGS.badges, ...(sec.badges || {}) },
    profile: { ...DEFAULT_SITE_SETTINGS.profile, ...(sec.profile || {}) },
    auth: { ...DEFAULT_SITE_SETTINGS.auth, ...(sec.auth || {}) },
  };
}

export function getUiLabel(settings: SiteSettings, key: string, fallback: string): string {
  const found = (settings.uiLabels || []).find((l) => l.key === key);
  return found?.text?.trim() || fallback;
}

export function maskPhoneNumber(phone: string): string {
  const p = (phone || "").trim();
  if (!p) return "";
  const digits = p.replace(/\D/g, "");
  if (digits.length < 6) return "XXXXXX";
  return `${p.slice(0, Math.min(5, p.length - 4))}XXXXXX${p.slice(-2)}`;
}

export function maskEmailAddress(email: string): string {
  const e = (email || "").trim();
  const at = e.indexOf("@");
  if (at <= 1) return e ? "***@***" : "";
  return `${e.slice(0, 2)}***${e.slice(at)}`;
}