"use client";

import { useEffect, useState } from "react";
import { API_URL } from "./api";
import { DEFAULT_SITE_SETTINGS, resolveSiteSettings, type SiteSettings } from "./siteSettings";

let cachedSettings: SiteSettings | null = null;
let inflight: Promise<SiteSettings> | null = null;

function loadOnce(): Promise<SiteSettings> {
  if (cachedSettings) return Promise.resolve(cachedSettings);
  if (!inflight) {
    inflight = fetch(`${API_URL}/cms-pages/site-settings/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        cachedSettings = j?.data ? resolveSiteSettings(j.data) : DEFAULT_SITE_SETTINGS;
        return cachedSettings;
      })
      .catch(() => DEFAULT_SITE_SETTINGS);
  }
  return inflight;
}

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(() => cachedSettings || DEFAULT_SITE_SETTINGS);
  useEffect(() => {
    let active = true;
    loadOnce().then((s) => {
      if (active) setSettings(s);
    });
    return () => {
      active = false;
    };
  }, []);
  return settings;
}
