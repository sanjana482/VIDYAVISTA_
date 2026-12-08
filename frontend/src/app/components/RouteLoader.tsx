"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function LoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);

  // Stop loader when route finishes changing
  useEffect(() => {
    setLoading(false);
  }, [pathname, searchParams]);

  // Intercept internal link clicks to trigger smooth route transition loader
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      const target = anchor.getAttribute("target");
      if (!href || target === "_blank" || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      try {
        const url = new URL(href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.search === window.location.search) return;
        setLoading(true);
      } catch {
        // ignore invalid URLs
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Safety auto-hide if navigation is cancelled or takes too long
  useEffect(() => {
    if (!loading) return;
    const t = window.setTimeout(() => setLoading(false), 6000);
    return () => window.clearTimeout(t);
  }, [loading]);

  if (!loading) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]">
      {/* Sleek animated top progress bar */}
      <div className="fixed inset-x-0 top-0 h-1 overflow-hidden bg-[#E1F1FA]">
        <div
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#0A5C91] via-[#0795DC] to-[#EC0E58]"
          style={{ animation: "vv-progress 1.1s ease-in-out infinite" }}
        />
      </div>

      {/* Subtle glassmorphic centered animated loader */}
      <div className="fixed inset-0 flex items-center justify-center bg-white/45 backdrop-blur-[2px]">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[#DCE8F3] bg-white/95 px-8 py-6 shadow-2xl shadow-[#0A5C91]/15">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-[3px] border-[#0795DC]/20 border-t-[#0795DC] animate-spin" />
            <span
              className="absolute inset-1.5 rounded-full border-[3px] border-[#EC0E58]/20 border-b-[#EC0E58]"
              style={{ animation: "spin 0.9s linear infinite reverse" }}
            />
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#0A5C91] to-[#EC0E58] text-[10px] font-black text-white shadow-sm">
              V
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs font-extrabold tracking-wide text-[#0B2A47]">
            <span>Loading VidyaVista</span>
            <span className="inline-flex gap-0.5">
              <span className="h-1 w-1 rounded-full bg-[#EC0E58] animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="h-1 w-1 rounded-full bg-[#0795DC] animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="h-1 w-1 rounded-full bg-[#0A5C91] animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes vv-progress {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(250%);
          }
        }
      `}</style>
    </div>
  );
}

export default function RouteLoader() {
  return (
    <Suspense fallback={null}>
      <LoaderInner />
    </Suspense>
  );
}
