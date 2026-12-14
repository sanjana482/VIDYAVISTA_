"use client";

import { useEffect, useState } from "react";
import { API_URL } from "../../lib/api";
import { formatViews } from "../../lib/formatViews";

interface BlogViewTrackerProps {
  slug: string;
  initialViews?: number;
  alreadyTracked?: boolean;
}

export default function BlogViewTracker({
  slug,
  initialViews = 0,
  alreadyTracked = false,
}: BlogViewTrackerProps) {
  const [views, setViews] = useState<number>(Number(initialViews || 0));

  useEffect(() => {
    setViews(Number(initialViews || 0));
  }, [initialViews]);

  useEffect(() => {
    if (!slug || alreadyTracked) return;
    const w = window as unknown as { __vvViewTracked?: Set<string> };
    w.__vvViewTracked = w.__vvViewTracked || new Set<string>();
    const loadKey = `blog:${slug}`;
    if (w.__vvViewTracked.has(loadKey)) return;
    w.__vvViewTracked.add(loadKey);

    let cancelled = false;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "blog", slug }),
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
        // Ignore network errors so article never breaks
      });

    return () => {
      cancelled = true;
    };
  }, [slug, alreadyTracked]);

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7F8] bg-[#EEF6FC] px-3 py-0.5 text-xs font-bold text-[#0A5C91]"
      title={`${views.toLocaleString("en-IN")} views`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5 text-[#0795DC]"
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
