"use client";

const COLORS = ["#3B0764", "#6B21A8", "#EA580C", "#1E1B4B", "#7C3AED", "#BE123C"];
const ROTATIONS = [-14, 11, -8, 13, -10, 9];
const Y_OFFSETS = [2, -2, 3, -1, 2, -2];

export default function CaptchaImage({ code }: { code: string }) {
  const chars = (code || "-----").split("");
  const seed = chars.reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 17);

  // Deterministic pseudo-random dots so SSR/client never flicker
  const dots = Array.from({ length: 18 }, (_, i) => ({
    cx: ((seed * (i + 5) * 37) % 192) + 14,
    cy: ((seed * (i + 11) * 23) % 44) + 8,
    r: (i % 3) * 0.5 + 1.4,
  }));

  return (
    <svg
      viewBox="0 0 220 60"
      role="img"
      aria-label="Security verification image"
      className="h-12 w-44 shrink-0 select-none rounded-full shadow-sm"
    >
      <defs>
        <linearGradient id="vvCapBg" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F5EEFF" />
          <stop offset="55%" stopColor="#FDF4F9" />
          <stop offset="100%" stopColor="#FFF5EB" />
        </linearGradient>
      </defs>

      <rect
        x="1.5"
        y="1.5"
        width="217"
        height="57"
        rx="28.5"
        fill="url(#vvCapBg)"
        stroke="#FDBA74"
        strokeWidth="2"
      />

      {/* Wavy crossing distortion lines */}
      <path
        d={`M 12 ${26 + (seed % 8)} Q 75 ${12 + (seed % 14)}, 140 ${34 - (seed % 10)} T 208 ${20 + (seed % 12)}`}
        fill="none"
        stroke="#A78BFA"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <path
        d={`M 10 ${38 - (seed % 7)} Q 90 ${48 - (seed % 12)}, 155 ${22 + (seed % 9)} T 208 ${38 - (seed % 8)}`}
        fill="none"
        stroke="#818CF8"
        strokeOpacity="0.42"
        strokeWidth="1.8"
      />
      <path
        d={`M 14 ${20 + (seed % 9)} C 70 ${36}, 145 ${14}, 206 ${42 - (seed % 8)}`}
        fill="none"
        stroke="#C084FC"
        strokeOpacity="0.38"
        strokeWidth="1.6"
      />

      {/* Noise dots */}
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="#94A3B8" fillOpacity="0.48" />
      ))}

      {/* Tilted colorful characters */}
      {chars.map((ch, idx) => {
        const x = 34 + idx * 31;
        const y = 39 + Y_OFFSETS[(idx + seed) % Y_OFFSETS.length];
        const rot = ROTATIONS[(idx + seed) % ROTATIONS.length];
        const fill = COLORS[(idx + seed) % COLORS.length];
        return (
          <text
            key={idx}
            x={x}
            y={y}
            fill={fill}
            fontSize="26"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            textAnchor="middle"
            transform={`rotate(${rot} ${x} ${y - 6})`}
          >
            {ch}
          </text>
        );
      })}
    </svg>
  );
}
