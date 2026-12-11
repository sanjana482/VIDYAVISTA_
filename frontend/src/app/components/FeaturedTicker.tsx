"use client";

// Featured Schools ticker: auto-scrolling strip right below the hero.
// - Two looks (set in admin): "pill" (compact) or "card" (rich)
// - Speed (set in admin): slow / normal / fast
// - Hover pauses the scroll, click opens a quick preview, "View Full Profile" opens the school page.
// Put this file in: frontend/src/app/components/FeaturedTicker.tsx

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { School } from "../data/schools";
import { BOARD_LABEL } from "../data/schools";
import { schoolPath } from "../lib/seo";
import { sectionBgStyle } from "../lib/homepageConfig";

export type FeaturedTickerConfig = {
  visible?: boolean;
  title?: string;
  hint?: string;
  displayStyle?: "pill" | "card" | "bar"; // pill = Crest Pill Glow, card = Elevated Crest Cards, bar = Clean Logo Bar
  speed?: "slow" | "normal" | "fast";
  source?: "featured" | "section";
  pauseOnHover?: boolean;
  edgeFade?: boolean;
  maxSchools?: number;
  style?: Record<string, string>;
};

const SECONDS_PER_SCHOOL = { slow: 7, normal: 4, fast: 2.2 } as const;
const AVATAR_COLORS = ["#0F2742", "#D81B60", "#00897B", "#2563EB", "#7C3AED", "#EA580C", "#0A5C91", "#B45309"];

function monogram(name: string): string {
  const words = name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const boardOf = (s: School) => BOARD_LABEL[s.board] ?? s.board;
const logoOf = (s: School) => s.logo || s.logoUrl || s.logo_url || "";

const shortBoard = (s: School) => (s.board && s.board !== "No Board" ? s.board : "");
const metaOf = (s: School) => `${s.city} · ${shortBoard(s) || s.type.replace(" School", "")}`;

function Avatar({ s, size, shape, glow }: { s: School; size: number; shape: "round" | "square" | "bare"; glow?: boolean }) {
  const logo = logoOf(s);
  const bare = shape === "bare" && !!logo; // logo-first: show the crest itself, no frame
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: shape === "round" ? "9999px" : bare ? 0 : 14,
    background: logo ? (bare ? "transparent" : "#fff") : AVATAR_COLORS[s.id % AVATAR_COLORS.length],
    fontSize: size * 0.36,
    boxShadow: glow ? "0 0 0 3px rgba(7,149,220,.14), 0 4px 14px rgba(7,149,220,.30)" : undefined,
    border: logo && !bare ? "1px solid #E8EEF4" : undefined,
  };
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden font-extrabold text-white"
      style={style}
      aria-hidden="true"
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className={`h-full w-full object-contain ${bare ? "" : "p-0.5"}`} loading="lazy" />
      ) : (
        monogram(s.name)
      )}
    </span>
  );
}

export default function FeaturedTicker({
  allSchools = [],
  config,
  sectionPickerIds = [],
}: {
  allSchools?: School[];
  config?: FeaturedTickerConfig;
  sectionPickerIds?: number[];
}) {
  const [open, setOpen] = useState<School | null>(null);

  const displayStyle = config?.displayStyle === "card" ? "card" : config?.displayStyle === "pill" ? "pill" : "bar";
  const speed = config?.speed === "slow" || config?.speed === "fast" ? config.speed : "normal";
  const pauseOnHover = config?.pauseOnHover !== false;
  const edgeFade = config?.edgeFade !== false;
  const max = Math.min(Math.max(Number(config?.maxSchools) || 12, 1), 40);
  const title = config?.title?.trim() || "Featured Schools";
  const hint = config?.hint ?? "Hover to pause · Click any school to preview";

  const list = useMemo(() => {
    let picked: School[] = [];
    if (config?.source === "section" && sectionPickerIds.length > 0) {
      const byId = new Map(allSchools.map((s) => [s.id, s]));
      picked = sectionPickerIds.map((id) => byId.get(id)).filter(Boolean) as School[];
    }
    if (picked.length === 0) {
      picked = allSchools.filter((s) => s.isFeatured).sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return picked.slice(0, max);
  }, [allSchools, config?.source, sectionPickerIds, max]);

  // Repeat short lists so the track is always wide enough, then double it for a seamless loop.
  const base = useMemo(() => {
    if (list.length === 0) return [];
    const times = Math.max(1, Math.ceil(8 / list.length));
    return Array.from({ length: times }, () => list).flat();
  }, [list]);

  // Close the preview with Escape + lock page scroll while it is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (config?.visible === false || list.length === 0) return null;

  const duration = Math.max(14, base.length * SECONDS_PER_SCHOOL[speed]);
  const track = [...base, ...base];

  return (
    <section
      className="border-y border-[#E3EAF2] bg-white"
      style={sectionBgStyle(config?.style as never)}
      aria-label={title}
    >
      <style
  dangerouslySetInnerHTML={{
    __html: `
      @keyframes vvft-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      .vvft-view { overflow: hidden; }
      .vvft-view[data-fade="1"] {
        -webkit-mask-image: linear-gradient(to right, transparent, #000 5%, #000 95%, transparent);
                mask-image: linear-gradient(to right, transparent, #000 5%, #000 95%, transparent);
      }
      .vvft-track { display: flex; width: max-content; animation: vvft-scroll var(--vvft-dur) linear infinite; will-change: transform; }
      .vvft-view[data-pause="1"]:hover .vvft-track,
      .vvft-view[data-paused="1"] .vvft-track { animation-play-state: paused; }
      .vvft-item { margin-right: 14px; flex: none; text-align: left; cursor: pointer; transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
      .vvft-item:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(10, 92, 145, .14); border-color: #B9D6EA; }
      .vvft-item:focus-visible { outline: 2px solid #0795DC; outline-offset: 2px; }
      .vvft-bar { margin-right: 0; border: 1px solid transparent; border-right-color: #E8EEF4; border-radius: 14px; box-shadow: none; }
      .vvft-bar:hover { transform: none; box-shadow: none; background: #F7FAFD; border-color: #E3EAF2; }
      .vvft-bar:hover .vvft-bar-name { color: #0795DC; }
      .vvft-bar .vvft-bar-name { transition: color .18s ease; }
      .vvft-elev { box-shadow: 0 10px 26px rgba(15, 39, 66, .10), 0 2px 6px rgba(15, 39, 66, .05); }
      @media (prefers-reduced-motion: reduce) {
        .vvft-track { animation: none; }
        .vvft-view { overflow-x: auto; }
      }
    `,
  }}
/>

      {displayStyle !== "bar" ? (
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 pb-1 pt-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#4B5B6E] sm:text-xs">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FEF0CF] text-[11px] text-[#D97706]" aria-hidden="true">★</span>
          {title}
        </div>
        {hint ? <p className="hidden text-xs text-[#8593A3] sm:block">{hint}</p> : null}
      </div>
      ) : null}

      <div
        className="vvft-view py-3"
        data-fade={edgeFade ? "1" : "0"}
        data-pause={pauseOnHover ? "1" : "0"}
        data-paused={open ? "1" : "0"}
        style={{ ["--vvft-dur" as string]: `${duration}s` } as CSSProperties}
      >
        <div className="vvft-track">
          {track.map((s, i) => {
            const isCopy = i >= base.length;
            const common = {
              type: "button" as const,
              onClick: () => setOpen(s),
              "aria-label": `${s.name}, ${s.city}. Open preview`,
              tabIndex: isCopy ? -1 : 0,
              "aria-hidden": isCopy ? true : undefined,
            };

            if (displayStyle === "bar") {
              return (
                <button
                  key={`${s.id}-${i}`}
                  {...common}
                  className="vvft-item vvft-bar flex items-center gap-3 px-5 py-2.5"
                >
                  <Avatar s={s} size={44} shape="bare" />
                  <span className="flex flex-col">
                    <span className="vvft-bar-name text-[15px] font-extrabold leading-tight text-[#0F2742]">{s.name}</span>
                    <span className="mt-0.5 text-[12.5px] text-[#8593A3]">{metaOf(s)}</span>
                  </span>
                </button>
              );
            }

            if (displayStyle === "card") {
              return (
                <button
                  key={`${s.id}-${i}`}
                  {...common}
                  className="vvft-item vvft-elev flex items-center gap-3.5 rounded-2xl border border-[#E3EAF2] bg-white px-4 py-3"
                >
                  <Avatar s={s} size={52} shape="square" />
                  <span className="flex flex-col">
                    <span className="flex items-center gap-2">
                      <span className="text-[15px] font-extrabold text-[#0F2742]">{s.name}</span>
                      <span className="rounded-full bg-[#FEF0CF] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">★ Featured</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#6B7A8C]">
                      <span>{metaOf(s)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#D97706]">{s.rating ? s.rating.toFixed(1) : "–"} ★</span>
                    </span>
                  </span>
                </button>
              );
            }

            return (
              <button
                key={`${s.id}-${i}`}
                {...common}
                className="vvft-item flex items-center gap-2.5 rounded-full border border-[#E3EAF2] bg-white py-2 pl-2 pr-4 shadow-sm"
              >
                <Avatar s={s} size={36} shape="round" glow />
                <span className="text-[15px] font-extrabold text-[#0F2742]">{s.name}</span>
                <span className="text-[13px] text-[#8593A3]">· {s.city}</span>
                <span className="rounded-full bg-[#FEF0CF] px-2 py-0.5 text-[10.5px] font-bold text-[#B45309]">★ Featured</span>
              </button>
            );
          })}
        </div>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0B2A47]/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`${open.name} preview`}
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        >
          <div className="relative w-full max-w-[520px] rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setOpen(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F6] text-lg text-[#42536A] transition hover:bg-[#E2E8F0]"
            >
              ✕
            </button>

            <div className="flex items-start gap-4 pr-10">
              <Avatar s={open} size={60} shape="square" />
              <div>
                <span className="inline-block rounded-full bg-[#FEF0CF] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">★ Featured School</span>
                <h3 className="mt-1.5 text-xl font-extrabold leading-tight text-[#0F2742]">{open.name}</h3>
                <p className="mt-1 text-sm text-[#6B7A8C]">{open.city}, India</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                ["Board", boardOf(open), "text-[#0F2742]"],
                ["Rating", open.rating ? `${open.rating.toFixed(1)} ★` : "–", "text-[#D97706]"],
                ["Type", open.type.replace(" School", ""), "text-[#0795DC]"],
              ].map(([label, value, color]) => (
                <div key={label} className="rounded-xl border border-[#E8EEF4] bg-[#F8FAFC] px-3 py-3 text-center">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8593A3]">{label}</div>
                  <div className={`mt-1 text-[15px] font-extrabold ${color}`}>{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="rounded-xl bg-[#EEF2F6] px-5 py-2.5 text-sm font-bold text-[#42536A] transition hover:bg-[#E2E8F0]"
              >
                Close
              </button>
              <Link
                href={schoolPath(open)}
                onClick={() => setOpen(null)}
                className="rounded-xl bg-[#0795DC] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#0795DC]/25 transition hover:bg-[#0A7FBC]"
              >
                View Full Profile →
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}