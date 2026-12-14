"use client";

import { useEffect, useState } from "react";
import { API_URL } from "../lib/api";
import { formatViews } from "../lib/formatViews";

interface SchoolViewTrackerProps {
  slug?: string;
  schoolId?: number;
  initialViews?: number;
  alreadyTracked?: boolean;
}

export default function SchoolViewTracker({
  slug,
  schoolId,
  initialViews = 0,
  alreadyTracked = false,
}: SchoolViewTrackerProps) {
  const [views, setViews] = useState<number>(Number(initialViews || 0));

  useEffect(() => {
    setViews(Number(initialViews || 0));
  }, [initialViews]);

  useEffect(() => {
    if (alreadyTracked) return;
    const identifier = slug || (schoolId ? String(schoolId) : "");
    if (!identifier) return;

    const w = window as unknown as { __vvViewTracked?: Set<string> };
    w.__vvViewTracked = w.__vvViewTracked || new Set<string>();
    const loadKey = `school:${identifier}`;
    if (w.__vvViewTracked.has(loadKey)) return;
    w.__vvViewTracked.add(loadKey);

    let cancelled = false;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "school", slug: identifier }),
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.views === "number") {
          setViews(data.views);
        }
      })
      .catch(() => {
        // Silently ignore network errors so profile page never breaks
      });

    return () => {
      cancelled = true;
    };
  }, [slug, schoolId, alreadyTracked]);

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
      <span>{views === 1 ? "1 view" : `${formatViews(views)} views`}</span>
    </span>
  );
}
