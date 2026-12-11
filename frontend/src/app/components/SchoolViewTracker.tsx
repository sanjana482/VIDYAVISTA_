"use client";

import { useEffect, useState } from "react";
import { formatViews } from "../lib/formatViews";

// Handles both "http://127.0.0.1:8000" and "http://127.0.0.1:8000/api" safely
const RAW_API = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const API_BASE = RAW_API.endsWith("/api") ? RAW_API : `${RAW_API}/api`;

interface SchoolViewTrackerProps {
  slug?: string;
  schoolId?: number;
  initialViews?: number;
}

/**
 * Displays the school's total views (real + admin boost) on the profile page
 * and sends a single POST request per browser session to increment real views.
 */
export default function SchoolViewTracker({
  slug,
  schoolId,
  initialViews = 0,
}: SchoolViewTrackerProps) {
  const [views, setViews] = useState<number>(Number(initialViews || 0));

  useEffect(() => {
    const identifier = slug || (schoolId ? String(schoolId) : "");
    if (!identifier) return;

    const sessionKey = `vv_viewed_${identifier}`;
    // Prevent duplicate view increments on refresh within the same browser session
    try {
      if (typeof window !== "undefined" && sessionStorage.getItem(sessionKey)) {
        return;
      }
    } catch {
      // Ignore storage restrictions
    }

    let cancelled = false;
    fetch(`${API_BASE}/schools/${encodeURIComponent(identifier)}/view/`, {
      method: "POST",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (typeof data?.views === "number") {
          setViews(data.views);
        } else {
          setViews((prev) => prev + 1);
        }
        try {
          if (typeof window !== "undefined") {
            sessionStorage.setItem(sessionKey, "1");
          }
        } catch {
          // Ignore storage restrictions
        }
      })
      .catch(() => {
        // Silently ignore network errors so profile page never breaks
      });

    return () => {
      cancelled = true;
    };
  }, [slug, schoolId]);

  if (views <= 0) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7F8] bg-[#EEF6FC] px-3.5 py-1.5 text-xs font-extrabold text-[#0A5C91] shadow-xs"
      title={`${views.toLocaleString("en-IN")} views`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 text-[#0795DC]"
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
      <span>{formatViews(views)} views</span>
    </span>
  );
}