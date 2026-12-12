"use client";

import { useState } from "react";

interface AboutReadMoreProps {
  text: string;
  previewLength?: number;
  className?: string;
}

/**
 * Truncates long "About" copy on listing pages with a clean Read More / Show Less toggle.
 */
export default function AboutReadMore({
  text,
  previewLength = 150,
  className = "mt-3 text-sm leading-relaxed text-[#4E5A68] sm:text-base",
}: AboutReadMoreProps) {
  const [expanded, setExpanded] = useState(false);

  const cleanText = (text || "").trim();
  if (!cleanText) return null;

  const isLong = cleanText.length > previewLength;
  const displayed =
    expanded || !isLong
      ? cleanText
      : `${cleanText.slice(0, previewLength).trimEnd()}…`;

  return (
    <div>
      <p className={className}>{displayed}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-[#0A7BBF] hover:text-[#EC0E58] hover:underline cursor-pointer sm:text-sm"
        >
          <span>{expanded ? "Show Less ▴" : "Read More ▾"}</span>
        </button>
      )}
    </div>
  );
}