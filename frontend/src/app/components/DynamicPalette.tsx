"use client";

import { useEffect, useState } from "react";
import { API_URL } from "../lib/api";

const DEFAULT_PALETTE = {
  primary: "#0A5C91",
  secondary: "#0795DC",
  accent: "#EC0E58",
  navbarBg: "#FFFFFF",
  footerBg: "#0B2A47",
  buttonBg: "#0795DC",
  buttonText: "#FFFFFF",
  pageBg: "#FFFFFF",
};

export default function DynamicPalette() {
  const [pal, setPal] = useState(DEFAULT_PALETTE);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/cms-pages/site-settings/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const cp = j?.data?.sections?.colorPalette;
        if (active && cp && typeof cp === "object") setPal((p) => ({ ...p, ...cp }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <style
      id="vv-dynamic-palette"
      dangerouslySetInnerHTML={{
        __html: `
          :root {
            --vv-primary: ${pal.primary};
            --vv-secondary: ${pal.secondary};
            --vv-accent: ${pal.accent};
            --vv-navbar-bg: ${pal.navbarBg};
            --vv-footer-bg: ${pal.footerBg};
            --vv-btn-bg: ${pal.buttonBg};
            --vv-btn-text: ${pal.buttonText};
            --vv-page-bg: ${pal.pageBg};
          }
          body { background-color: ${pal.pageBg}; }
          header { background-color: ${pal.navbarBg}; }
          footer { background-color: ${pal.footerBg}; }
        `,
      }}
    />
  );
}
