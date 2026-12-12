"use client";

import { useEffect, useState } from "react";
import { API_URL } from "./api";

export interface ListingSeoData {
  url?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  topSchoolsHeading?: string;
  aboutHeading?: string;
  aboutBody?: string;
  highlights?: string[];
  faqs?: { q: string; a: string }[];
}

export function useListingSeo(): ListingSeoData | null {
  const [data, setData] = useState<ListingSeoData | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = window.location.pathname + window.location.search;
    let active = true;
    fetch(`${API_URL}/listing-seo/?url=${encodeURIComponent(url)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.ok && j?.data) setData(j.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return data;
}

export function useListingSeoPayload(): { url: string; data: ListingSeoData | null; templates: Record<string, any> } | null {
  const [payload, setPayload] = useState<{ url: string; data: ListingSeoData | null; templates: Record<string, any> } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = window.location.pathname + window.location.search;
    let active = true;
    fetch(`${API_URL}/listing-seo/?url=${encodeURIComponent(url)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.ok) setPayload(j);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return payload;
}
