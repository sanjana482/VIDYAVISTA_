"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { API_URL } from "./api";
import type { ListingEditorialConfig } from "./editorialPlaceholders";

export interface ListingSeoData {
  url?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  topSchoolsHeading?: string;
  topHeading?: string;
  topCount?: number;
  aboutHeading?: string;
  aboutBody?: string;
  highlightsHeading?: string;
  highlights?: string[];
  faqHeading?: string;
  faqs?: { q: string; a: string }[];
  blocks?: Record<string, string>;
}

export function useListingSeo(): ListingSeoData | null {
  const payload = useListingSeoPayload();
  return payload?.data ?? null;
}

export function useListingSeoPayload(): { url: string; data: ListingSeoData | null; templates: Record<string, any>; editorial?: ListingEditorialConfig; helplines?: Record<string, string> } | null {
  const pathname = usePathname() || "/schools";
  const searchParams = useSearchParams();
  const qStr = searchParams ? searchParams.toString() : "";
  const fullUrl = qStr ? `${pathname}?${qStr}` : pathname;

  const [payload, setPayload] = useState<{ url: string; data: ListingSeoData | null; templates: Record<string, any>; editorial?: ListingEditorialConfig; helplines?: Record<string, string> } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/listing-seo/?url=${encodeURIComponent(fullUrl)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.ok) setPayload(j);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fullUrl]);

  return payload;
}
