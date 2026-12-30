import legacyMapJson from "./legacyVidyaVistaSeo.json";

export type LegacySeoEntry = {
  t: string;
  d: string;
  k?: string;
};

const LEGACY_SEO_MAP = legacyMapJson as Record<string, LegacySeoEntry>;

export function getLegacyVidyaVistaSeo(rawPath?: string | null): {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath: string;
} | null {
  if (!rawPath) return null;
  const clean = rawPath
    .split("?")[0]
    .trim()
    .replace(/\/+$/, "")
    .replace("-available-in-", "-in-")
    .toLowerCase();
  const key = clean || "/";
  const hit = LEGACY_SEO_MAP[key];
  if (!hit) return null;
  return {
    title: hit.t,
    description: hit.d,
    ...(hit.k ? { keywords: hit.k } : {}),
    canonicalPath: key,
  };
}
