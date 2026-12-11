/**
 * Formats raw school view counts into clean Indian short notation.
 * Examples: 42 -> "42", 1250 -> "1.3K", 140000 -> "1.4L"
 */
export function formatViews(count?: number | null): string {
  const n = Number(count || 0);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n >= 100000) return `${(n / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return n.toLocaleString("en-IN");
}