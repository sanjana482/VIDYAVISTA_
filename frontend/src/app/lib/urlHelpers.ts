export function slugifyUrlPart(val?: string | null): string {
  return String(val || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type DetailSlugInput = {
  slug?: string | null;
  name?: string | null;
  city?: string | null;
  state?: string | null;
  type?: string | null;
  sections?: string[] | null;
};

/**
 * Builds `<slug>-<city>-<state>` without duplicating city or state segments
 * if they are already present at the end of `slug`.
 */
export function buildDetailSlug(inst: DetailSlugInput): string {
  const baseSlug = slugifyUrlPart(inst.slug || inst.name || "institution") || "institution";
  const citySlug = slugifyUrlPart(inst.city);
  const stateSlug = slugifyUrlPart(inst.state);

  // Strip any existing trailing city/state repetitions so they are never duplicated
  let clean = baseSlug;
  let changed = true;
  while (changed) {
    changed = false;
    if (citySlug && stateSlug && clean.endsWith(`-${citySlug}-${stateSlug}`)) {
      clean = clean.slice(0, -(citySlug.length + stateSlug.length + 2));
      changed = true;
    } else if (stateSlug && clean.endsWith(`-${stateSlug}`)) {
      clean = clean.slice(0, -(stateSlug.length + 1));
      changed = true;
    } else if (citySlug && clean.endsWith(`-${citySlug}`)) {
      clean = clean.slice(0, -(citySlug.length + 1));
      changed = true;
    }
  }
  if (!clean) clean = baseSlug;

  const hasCity = citySlug && (clean === citySlug || clean.endsWith(`-${citySlug}`) || clean.includes(`-${citySlug}-`));
  const hasState = stateSlug && (clean === stateSlug || clean.endsWith(`-${stateSlug}`) || clean.includes(`-${stateSlug}-`));

  let finalSlug = clean;
  if (citySlug && !hasCity) {
    finalSlug = `${finalSlug}-${citySlug}`;
  }
  if (stateSlug && !hasState) {
    finalSlug = `${finalSlug}-${stateSlug}`;
  }
  return finalSlug;
}

export function getSchoolCategoryPrefix(type?: string | null): "boarding-school" | "day-school" | "play-school" {
  const t = String(type || "").toLowerCase();
  if (t.includes("boarding")) return "boarding-school";
  if (t.includes("play")) return "play-school";
  return "day-school";
}

export function buildSchoolDetailPath(inst: DetailSlugInput): string {
  const prefix = getSchoolCategoryPrefix(inst.type);
  return `/${prefix}/${buildDetailSlug(inst)}`;
}

export function getCollegeCategoryPrefix(sections?: string[] | null): "engineering-college" | "management-college" {
  const secs = Array.isArray(sections) ? sections.map((s) => String(s).toLowerCase().trim()) : [];
  const hasEng = secs.some((s) => s === "engineering" || s === "eng");
  const hasMgmt = secs.some((s) => s === "management" || s === "mgmt");
  if (hasMgmt && !hasEng) return "management-college";
  return "engineering-college";
}

export function buildCollegeDetailPath(inst: DetailSlugInput): string {
  const prefix = getCollegeCategoryPrefix(inst.sections);
  return `/${prefix}/${buildDetailSlug(inst)}`;
}
