// TypeScript schema, defaults, and style helpers for all 23 dynamic Homepage sections.
import type { CSSProperties } from "react";
import type { CMSPageData } from "./cmsApi";

export type SectionStyle = {
  headingColor?: string;
  subtextColor?: string;
  bgColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  badgeColor?: string;
  headingFont?: string;
  bodyFont?: string;
  fontSize?: "" | "small" | "medium" | "large";
  fontWeight?: "" | "normal" | "bold";
};

export type HomepageConfig = {
  navbar: {
    visible: boolean;
    logo: string;
    ctaText: string;
    loginText: string;
    signupText: string;
    items: { label: string; link: string; visible: boolean }[];
    style: SectionStyle;
  };
  hero: {
    visible: boolean;
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    showAirplane?: boolean;
    bgAnimation?: "auto" | "on" | "off";
    bgMediaType?: "none" | "image" | "video";
    bgMediaUrl?: string;
    bgMediaOpacity?: number;
    style: SectionStyle;
  };
  heroStats: {
    visible: boolean;
    items: { label: string; value: string; auto: boolean }[];
    style: SectionStyle;
  };
  searchCard: {
    visible: boolean;
    title: string;
    subtitle: string;
    tabs: { type: string; shortLabel: string; icon: string }[];
    statePlaceholder: string;
    cityPlaceholder: string;
    directSearchLabel: string;
    searchPlaceholder: string;
    style: SectionStyle;
  };
  ticker: {
    visible: boolean;
    items: { icon: string; label: string; autoStates?: boolean }[];
    style: SectionStyle;
  };
  findYourFit: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    cards: { title: string; description: string; link: string; image: string; icon: string }[];
    style: SectionStyle;
  };
  cityPicker: {
    visible: boolean;
    badge: string;
    heading: string;
    description: string;
    buttonText: string;
    maxCities: number;
    selectedCities: string[];
    style: SectionStyle;
  };
  featuredSchools: {
    visible: boolean;
    eyebrow: string;
    heading: string;
    subtext: string;
    badge: string;
    buttonText: string;
    schoolIds: number[];
    style: SectionStyle;
  };
  parentDesk: {
    visible: boolean;
    badge: string;
    heading: string;
    buttonText: string;
    buttonLink: string;
    cards: { icon: string; title: string; description: string; link: string }[];
    checklistHeading: string;
    checklistSubtext: string;
    checklist: string[];
    style: SectionStyle;
  };
  highestRated: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    buttonText: string;
    limit: number;
    style: SectionStyle;
  };
  topStates: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    buttonText: string;
    items: { name: string; image: string; slug: string }[];
    style: SectionStyle;
  };
  popularCities: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    buttonText: string;
    items: { name: string; image: string; slug: string }[];
    style: SectionStyle;
  };
  howFamiliesDecide: {
    visible: boolean;
    badge: string;
    title: string;
    steps: { number: string; title: string; description: string }[];
    style: SectionStyle;
  };
  boards: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    items: { name: string; fullForm: string; icon: string; link: string; visible: boolean }[];
    style: SectionStyle;
  };
  admissionJourney: {
    visible: boolean;
    badge: string;
    title: string;
    subtitle: string;
    steps: { number: string; title: string; description: string }[];
    style: SectionStyle;
  };
  counsellingForm: {
    visible: boolean;
    badge: string;
    title: string;
    description: string;
    placeholder: string;
    buttonText: string;
    footnote: string;
    style: SectionStyle;
  };
  recommendedSchools: {
    visible: boolean;
    eyebrow: string;
    heading: string;
    subtext: string;
    badge: string;
    buttonText: string;
    schoolIds: number[];
    style: SectionStyle;
  };
  parentGuides: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    buttonText: string;
    style: SectionStyle;
  };
  forSchoolsCta: {
    visible: boolean;
    badge: string;
    heading: string;
    description: string;
    bullet: string;
    button1: { text: string; link: string };
    button2: { text: string; link: string };
    style: SectionStyle;
  };
  faqSection: {
    visible: boolean;
    badge: string;
    heading: string;
    subtext: string;
    cardTitle: string;
    cardSubtext: string;
    ctaText: string;
    ctaLink: string;
    style: SectionStyle;
  };
  faqs: { q: string; a: string }[];
  featuresStrip: {
    visible: boolean;
    ctaText: string;
    cards: { icon: string; title: string; description: string }[];
    style: SectionStyle;
  };
  homeEditorial?: {
    visible?: boolean;
    badge?: string;
    title?: string;
    subtitle?: string;
    html?: string;
    style?: SectionStyle;
  };
  footer: {
    visible: boolean;
    tagline: string;
    subTagline: string;
    email: string;
    phone: string;
    whatsapp: string;
    newsletterLabel: string;
    newsletterPlaceholder: string;
    newsletterButton: string;
    social: { label: string; text: string; url: string }[];
    columns: { heading: string; links: { label: string; href: string }[] }[];
    regions: { name: string; types: string[]; cities: string[] }[];
    disclaimer: string;
    copyright: string;
    style: SectionStyle;
  };
  seo: {
    title: string;
    description: string;
    ogImage: string;
  };
};

const FONT_SIZE_SCALE: Record<string, string> = {
  small: "0.92rem",
  medium: "1rem",
  large: "1.12rem",
};

export function sectionBgStyle(style?: SectionStyle): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties = {};
  if (style.bgColor) css.background = style.bgColor;
  if (style.bodyFont) css.fontFamily = style.bodyFont;
  if (style.fontSize && FONT_SIZE_SCALE[style.fontSize]) css.fontSize = FONT_SIZE_SCALE[style.fontSize];
  if (style.fontWeight === "bold") css.fontWeight = 700;
  if (style.fontWeight === "normal") css.fontWeight = 400;
  return Object.keys(css).length ? css : undefined;
}

export function headingStyle(style?: SectionStyle): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties = {};
  if (style.headingColor) css.color = style.headingColor;
  if (style.headingFont) css.fontFamily = style.headingFont;
  if (style.fontWeight === "bold") css.fontWeight = 800;
  if (style.fontWeight === "normal") css.fontWeight = 500;
  return Object.keys(css).length ? css : undefined;
}

export function subtextStyle(style?: SectionStyle): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties = {};
  if (style.subtextColor) css.color = style.subtextColor;
  if (style.bodyFont) css.fontFamily = style.bodyFont;
  return Object.keys(css).length ? css : undefined;
}

export function buttonStyle(style?: SectionStyle): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties = {};
  if (style.buttonColor) css.background = style.buttonColor;
  if (style.buttonTextColor) css.color = style.buttonTextColor;
  return Object.keys(css).length ? css : undefined;
}

export function badgeStyle(style?: SectionStyle): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties = {};
  if (style.badgeColor) css.color = style.badgeColor;
  return Object.keys(css).length ? css : undefined;
}

export function resolveHomepageConfig(cms: CMSPageData | null): Partial<HomepageConfig> {
  if (!cms) return {};
  const sec = cms.sections && !Array.isArray(cms.sections) ? (cms.sections as Record<string, any>) : {};
  const out: Partial<HomepageConfig> = { ...sec };

  // Merge flat CMS fields for compatibility
  if (cms.subtitle || cms.title || cms.content_html || sec.hero_title_line2) {
    out.hero = {
      ...(sec.hero || {}),
      visible: sec.hero?.visible ?? true,
      badge: cms.subtitle || sec.hero?.badge || "A Brighter Future Begins Here",
      titleLine1: cms.title || sec.hero?.titleLine1 || "Find the School",
      titleLine2: sec.hero_title_line2 || sec.hero?.titleLine2 || "That Feels Right.",
      subtitle: cms.content_html || sec.hero?.subtitle || "",
      style: sec.hero?.style || {},
    };
  }
  if (cms.meta_title || cms.meta_description || sec.seo) {
    out.seo = {
      title: cms.meta_title || sec.seo?.title || "",
      description: cms.meta_description || sec.seo?.description || "",
      ogImage: sec.seo?.ogImage || "/logo.png",
    };
  }
  if (Array.isArray(cms.faqs) && cms.faqs.length > 0) {
    out.faqs = cms.faqs;
  }
  return out;
}
