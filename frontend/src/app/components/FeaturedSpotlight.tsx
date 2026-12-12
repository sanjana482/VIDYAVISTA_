"use client";

// Featured Spotlight: animated card carousel for the listing page hero (right side).
// Put this file in: frontend/src/app/components/FeaturedSpotlight.tsx
//
// Usage on the listing page:
//   <FeaturedSpotlight schools={featuredSchoolsOfThisList} />
// (pass only the schools that are isFeatured, ideally already filtered for the current state/type)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import type { School } from "../data/schools";
import { BOARD_LABEL, stateFor } from "../data/schools";
import { schoolPath } from "../lib/seo";
import { formatViews } from "../lib/formatViews";

const GRADIENTS = [
  ["#0F766E", "#0E9AA7"],
  ["#1D4ED8", "#0795DC"],
  ["#7C3AED", "#C026D3"],
  ["#B45309", "#EA580C"],
  ["#0F2742", "#0A5C91"],
  ["#BE123C", "#E11D48"],
];

const AUTO_MS = 5500;

// Tolerant readers: your School type may name these fields differently.
const anyOf = (s: School) => s as unknown as Record<string, unknown>;
const logoOf = (s: School) => String(s.logo || s.logoUrl || s.logo_url || "");
const boardOf = (s: School) => BOARD_LABEL[s.board] ?? s.board;
function feeOf(s: School): number | null {
  const o = anyOf(s);
  const v = o.fee ?? o.feeMin ?? o.fee_min ?? o.minFee ?? o.annualFee;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function FeaturedSpotlight({
  schools = [],
  intervalMs = AUTO_MS,
}: {
  schools?: School[];
  intervalMs?: number;
}) {
  const list = useMemo(() => schools.slice(0, 8), [schools]);
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0); // restarts the progress bar
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (to: number, d: 1 | -1) => {
      if (list.length === 0) return;
      setDir(d);
      setIdx((to + list.length) % list.length);
      setTick((t) => t + 1);
    },
    [list.length]
  );
  const next = useCallback(() => go(idx + 1, 1), [go, idx]);
  const prev = useCallback(() => go(idx - 1, -1), [go, idx]);

  useEffect(() => {
    if (paused || list.length < 2) return;
    const t = setTimeout(next, intervalMs);
    return () => clearTimeout(t);
  }, [paused, list.length, intervalMs, next, tick]);

  useEffect(() => {
    if (idx >= list.length) setIdx(0);
  }, [list.length, idx]);

  if (list.length === 0) return null;

  const s = list[idx];
  const [c1, c2] = GRADIENTS[s.id % GRADIENTS.length];
  const logo = logoOf(s);
  const fee = feeOf(s);
  const viewsCount = Number(s.views ?? 0);
  const where = [s.city, stateFor(s) || ""].filter(Boolean).join(", ");

  return (
    <aside
      className="vvsp"
      aria-roledescription="carousel"
      aria-label="Featured schools"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        .vvsp { position: relative; width: 100%; max-width: 460px; background: #fff; border-radius: 22px; overflow: hidden;
          border: 1px solid #E3EAF2; box-shadow: 0 18px 50px rgba(15,39,66,.12); }
        .vvsp-top { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; }
        .vvsp-label { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; color: #0795DC; }
        .vvsp-live { width: 8px; height: 8px; border-radius: 99px; background: #0795DC; position: relative; }
        .vvsp-live::after { content: ""; position: absolute; inset: -4px; border-radius: 99px; border: 2px solid #0795DC; opacity: 0;
          animation: vvsp-ping 2s ease-out infinite; }
        @keyframes vvsp-ping { 0% { transform: scale(.5); opacity: .7; } 100% { transform: scale(1.6); opacity: 0; } }
        .vvsp-nav { display: flex; gap: 6px; }
        .vvsp-btn { width: 30px; height: 30px; border-radius: 99px; border: 1px solid #D5DFEA; background: #fff; color: #0F2742;
          font-size: 14px; cursor: pointer; transition: background .15s, transform .15s, border-color .15s; }
        .vvsp-btn:hover { background: #F0F7FC; border-color: #0795DC; }
        .vvsp-btn:active { transform: scale(.92); }
        .vvsp-btn:focus-visible, .vvsp-cta:focus-visible, .vvsp-dot:focus-visible { outline: 2px solid #0795DC; outline-offset: 2px; }

        .vvsp-stage { position: relative; overflow: hidden; }
        .vvsp-slide { animation: vvsp-in-r .55s cubic-bezier(.22,.8,.3,1) both; }
        .vvsp-slide[data-dir="-1"] { animation-name: vvsp-in-l; }
        @keyframes vvsp-in-r { from { opacity: 0; transform: translateX(36px); } to { opacity: 1; transform: none; } }
        @keyframes vvsp-in-l { from { opacity: 0; transform: translateX(-36px); } to { opacity: 1; transform: none; } }

        .vvsp-hero { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
          padding: 18px 20px 20px; color: #fff; min-height: 128px; overflow: hidden; background-size: 160% 160%;
          animation: vvsp-drift 9s ease-in-out infinite alternate; }
        @keyframes vvsp-drift { from { background-position: 0% 50%; } to { background-position: 100% 50%; } }
        .vvsp-hero::after { content: ""; position: absolute; top: 0; bottom: 0; width: 60px; left: -80px;
          background: linear-gradient(100deg, transparent, rgba(255,255,255,.22), transparent); transform: skewX(-18deg);
          animation: vvsp-shine 4.5s ease-in-out infinite; }
        @keyframes vvsp-shine { 0%, 55% { left: -80px; } 100% { left: 115%; } }
        .vvsp-badge { position: absolute; top: 14px; left: 20px; background: #FBBF24; color: #3B2A00; font-size: 11px; font-weight: 800;
          padding: 4px 10px; border-radius: 99px; }
        .vvsp-rate { position: absolute; top: 14px; right: 16px; background: rgba(0,0,0,.25); font-size: 12px; font-weight: 800;
          padding: 3px 9px; border-radius: 99px; }
        .vvsp-logo { flex: none; width: 56px; height: 56px; border-radius: 16px; background: rgba(255,255,255,.95); display: grid;
          place-items: center; overflow: hidden; box-shadow: 0 6px 18px rgba(0,0,0,.2); font-weight: 800; font-size: 20px; }
        .vvsp-logo img { width: 100%; height: 100%; object-fit: contain; }

        .vvsp-body { padding: 14px 20px 6px; }
        .vvsp-tags { display: flex; flex-wrap: wrap; gap: 8px; }
        .vvsp-tag { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: #F1F5F9; color: #334155; }
        .vvsp-tag[data-k="board"] { background: #E7F3FB; color: #0A69A8; }
        .vvsp-tag[data-k="views"] { display: inline-flex; align-items: center; gap: 4px; background: #EEF6FC; color: #0A5C91; border: 1px solid #CBE7F8; }
        .vvsp-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-top: 16px; }
        .vvsp-fee small { display: block; font-size: 12px; color: #64748B; }
        .vvsp-fee b { font-size: 22px; color: #0F2742; font-weight: 800; }
        .vvsp-cta { display: inline-block; background: #E11D48; color: #fff; font-weight: 800; font-size: 14px; padding: 11px 20px;
          border-radius: 99px; text-decoration: none; transition: transform .15s, box-shadow .15s, background .15s; box-shadow: 0 8px 18px rgba(225,29,72,.28); }
        .vvsp-cta:hover { transform: translateY(-2px); background: #CF1040; }

        .vvsp-foot { display: flex; align-items: center; justify-content: center; gap: 7px; padding: 14px 0 16px; }
        .vvsp-dot { width: 7px; height: 7px; border-radius: 99px; background: #CBD5E1; border: 0; padding: 0; cursor: pointer;
          transition: width .3s ease, background .3s ease; }
        .vvsp-dot[aria-current="true"] { width: 26px; background: #0795DC; }
        .vvsp-bar { position: absolute; left: 0; bottom: 0; height: 3px; background: #0795DC; width: 0; animation: vvsp-fill linear both; }
        .vvsp[data-paused="1"] .vvsp-bar { animation-play-state: paused; }
        @keyframes vvsp-fill { from { width: 0; } to { width: 100%; } }

        @media (prefers-reduced-motion: reduce) {
          .vvsp-slide, .vvsp-hero, .vvsp-hero::after, .vvsp-live::after, .vvsp-bar { animation: none !important; }
        }
      ` }} />

      <div className="vvsp-top">
        <span className="vvsp-label">
          <span className="vvsp-live" aria-hidden="true" />
          Featured partner schools
        </span>
        {list.length > 1 ? (
          <div className="vvsp-nav">
            <button type="button" className="vvsp-btn" onClick={prev} aria-label="Previous school">←</button>
            <button type="button" className="vvsp-btn" onClick={next} aria-label="Next school">→</button>
          </div>
        ) : null}
      </div>

      <div className="vvsp-stage" data-paused={paused ? "1" : "0"} aria-live="polite">
        <div key={s.id + "-" + idx} className="vvsp-slide" data-dir={dir}>
          <div
            className="vvsp-hero"
            style={{ backgroundImage: `linear-gradient(120deg, ${c1}, ${c2}, ${c1})` } as CSSProperties}
          >
            <span className="vvsp-badge">★ Featured partner</span>
            {s.rating ? <span className="vvsp-rate">{s.rating.toFixed(1)} ★</span> : null}
            <div style={{ position: "relative", zIndex: 1, paddingTop: 22 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>{s.name}</h3>
              <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.92 }}>{where}</p>
            </div>
            <span className="vvsp-logo" style={{ color: c1 }} aria-hidden="true">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt="" loading="lazy" />
              ) : (
                s.name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
              )}
            </span>
          </div>

          <div className="vvsp-body">
            <div className="vvsp-tags">
              <span className="vvsp-tag" data-k="board">{boardOf(s)}</span>
              {s.type ? <span className="vvsp-tag">{s.type}</span> : null}
              {viewsCount > 0 ? (
                <span className="vvsp-tag" data-k="views" title={`${viewsCount.toLocaleString("en-IN")} views`}>
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    style={{ color: "#0795DC", flexShrink: 0 }}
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
                  <span>{formatViews(viewsCount)} views</span>
                </span>
              ) : null}
            </div>
            <div className="vvsp-row">
              {fee ? (
                <div className="vvsp-fee">
                  <small>Annual tuition from</small>
                  <b>{inr(fee)}</b>
                </div>
              ) : (
                <div className="vvsp-fee">
                  <small>Fees</small>
                  <b style={{ fontSize: 16 }}>Ask the school</b>
                </div>
              )}
              <Link href={schoolPath(s)} className="vvsp-cta">
                Enquire now
              </Link>
            </div>
          </div>
        </div>
      </div>

      {list.length > 1 ? (
        <div className="vvsp-foot">
          {list.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="vvsp-dot"
              aria-label={`Show ${x.name}`}
              aria-current={i === idx ? "true" : undefined}
              onClick={() => go(i, i >= idx ? 1 : -1)}
            />
          ))}
        </div>
      ) : (
        <div style={{ height: 12 }} />
      )}

      {list.length > 1 ? (
        <span
          key={"bar-" + tick + "-" + idx}
          className="vvsp-bar"
          style={{ animationDuration: `${intervalMs}ms` }}
          aria-hidden="true"
        />
      ) : null}
    </aside>
  );
}