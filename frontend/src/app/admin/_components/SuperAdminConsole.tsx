"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, post, getToken, clearToken } from "../_lib/api";
import { BACKEND_ORIGIN } from "../../lib/api";

const get = <T,>(path: string) => api<T>(path);

type TabId =
  | "dashboard"
  | "site-settings"
  | "homepage"
  | "color-palette"
  | "schools"
  | "owners"
  | "parents"
  | "enquiries"
  | "plans"
  | "listing-seo"
  | "info-pages"
  | "email-broadcast"
  | "blogs";

const PRESETS = [
  { name: "VidyaVista Blue", palette: { primary: "#0A5C91", secondary: "#0795DC", accent: "#EC0E58", navbarBg: "#FFFFFF", footerBg: "#0B2A47", buttonBg: "#0795DC", buttonText: "#FFFFFF", pageBg: "#FFFFFF" } },
  { name: "Royal Purple", palette: { primary: "#4F1D85", secondary: "#7C3AED", accent: "#EC0E58", navbarBg: "#FFFFFF", footerBg: "#2E1065", buttonBg: "#4F1D85", buttonText: "#FFFFFF", pageBg: "#FAF5FF" } },
  { name: "Emerald Academic", palette: { primary: "#065F46", secondary: "#059669", accent: "#D97706", navbarBg: "#FFFFFF", footerBg: "#064E3B", buttonBg: "#065F46", buttonText: "#FFFFFF", pageBg: "#F8FAFC" } },
  { name: "Warm Saffron", palette: { primary: "#9A3412", secondary: "#EA580C", accent: "#0A5C91", navbarBg: "#FFFFFF", footerBg: "#431407", buttonBg: "#EA580C", buttonText: "#FFFFFF", pageBg: "#FFFBF5" } },
];

export default function SuperAdminConsole() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  // Dashboard & core data
  const [stats, setStats] = useState<any>(null);
  const [siteCfg, setSiteCfg] = useState<any>({});
  const [hpCfg, setHpCfg] = useState<any>({});
  const [schoolsList, setSchoolsList] = useState<any[]>([]);
  const [schoolQ, setSchoolQ] = useState("");
  const [editingSchoolSeo, setEditingSchoolSeo] = useState<any | null>(null);
  const [usersData, setUsersData] = useState<{ owners: any[]; parents: any[]; counsellorLeads: any[] }>({ owners: [], parents: [], counsellorLeads: [] });
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [plansData, setPlansData] = useState<{ plans: any[]; coupons: any[]; memberships: any[]; invoices: any[] }>({ plans: [], coupons: [], memberships: [], invoices: [] });
  const [seoData, setSeoData] = useState<any>({ templates: {}, schools: { items: [], total: 0 }, urls: {} });
  const [infoPages, setInfoPages] = useState<{ meta: any[]; pages: Record<string, any> }>({ meta: [], pages: {} });
  const [activeInfoSlug, setActiveInfoSlug] = useState("parents-guide");
  const [emailBc, setEmailBc] = useState<{ templates: Record<string, any>; states: string[]; cities: string[] }>({ templates: {}, states: [], cities: [] });
  const [activeTplKey, setActiveTplKey] = useState("school_registration");
  const [bcForm, setBcForm] = useState({ audience: "both", state: "", city: "", templateKey: "" });
  const [blogs, setBlogs] = useState<any[]>([]);
  const [blogForm, setBlogForm] = useState({ id: null as number | null, title: "", category: "Choosing a school", excerpt: "", body: "", meta_title: "", meta_description: "", is_published: true });

  const [newPlan, setNewPlan] = useState({ name: "", price: "9999", validity_days: "365", leads_limit: "100" });
  const [newCoupon, setNewCoupon] = useState({ code: "", discount_percent: "15" });
  const [pwInputs, setPwInputs] = useState<Record<number, string>>({});

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3200);
  };

  const loadTab = useCallback(async (t: TabId) => {
    if (!getToken()) {
      router.replace("/admin/login");
      return;
    }
    try {
      if (t === "dashboard") {
        const s = await get<any>("/stats");
        setStats(s);
      } else if (t === "site-settings" || t === "color-palette") {
        const res = await get<any>("/sa/site-settings/");
        if (res?.config) setSiteCfg(res.config);
      } else if (t === "homepage") {
        const res = await get<any>("/sa/homepage/");
        if (res?.config) setHpCfg(res.config);
      } else if (t === "schools") {
        const res = await get<any>(`/schools?limit=30&q=${encodeURIComponent(schoolQ)}`);
        setSchoolsList(res?.data || res?.results || []);
      } else if (t === "owners" || t === "parents") {
        const res = await get<any>("/sa/users/");
        setUsersData({ owners: res?.owners || [], parents: res?.parents || [], counsellorLeads: res?.counsellorLeads || [] });
      } else if (t === "enquiries") {
        const [eRes, uRes] = await Promise.all([get<any>("/enquiries?limit=50"), get<any>("/sa/users/")]);
        setEnquiries(eRes?.data || eRes?.results || []);
        setUsersData((p) => ({ ...p, counsellorLeads: uRes?.counsellorLeads || [] }));
      } else if (t === "plans") {
        const res = await get<any>("/sa/plans-coupons/");
        setPlansData({ plans: res?.plans || [], coupons: res?.coupons || [], memberships: res?.memberships || [], invoices: res?.invoices || [] });
      } else if (t === "listing-seo") {
        const res = await get<any>(`/sa/listing-seo/?q=${encodeURIComponent(schoolQ)}`);
        setSeoData(res);
      } else if (t === "info-pages") {
        const res = await get<any>("/sa/info-pages/");
        setInfoPages({ meta: res?.meta || [], pages: res?.pages || {} });
      } else if (t === "email-broadcast") {
        const res = await get<any>("/sa/email-broadcast/");
        setEmailBc({ templates: res?.templates || {}, states: res?.states || [], cities: res?.cities || [] });
      } else if (t === "blogs") {
        const res = await get<any>("/sa/blogs/");
        setBlogs(res?.posts || []);
      }
    } catch (err: any) {
      if (String(err?.message || "").toLowerCase().includes("auth") || String(err?.message || "").includes("401")) {
        clearToken();
        router.replace("/admin/login");
      }
    }
  }, [router, schoolQ]);

  useEffect(() => {
    loadTab(tab);
  }, [tab, loadTab]);

  const saveSiteCfg = async (sectionKey: string, data: any, msg = "Saved!") => {
    setBusy(true);
    try {
      const res = await post<any>("/sa/site-settings/", { sectionKey, data });
      if (res?.config) setSiteCfg(res.config);
      notify(msg);
    } catch (e: any) {
      notify(e?.message || "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const NAV_GROUPS: { group: string; items: { id: TabId; label: string; icon: string }[] }[] = [
    {
      group: "Overview",
      items: [{ id: "dashboard", label: "Dashboard", icon: "📊" }],
    },
    {
      group: "Site Settings & Design",
      items: [
        { id: "site-settings", label: "Site Settings (Logo, Tax, Email)", icon: "⚙️" },
        { id: "homepage", label: "Banner & Text (Homepage)", icon: "🏠" },
        { id: "color-palette", label: "Website Colour Palette", icon: "🎨" },
      ],
    },
    {
      group: "Schools & Users",
      items: [
        { id: "schools", label: "All Schools", icon: "🏫" },
        { id: "owners", label: "Owners & Passwords", icon: "👔" },
        { id: "parents", label: "Parents & Passwords", icon: "👪" },
        { id: "enquiries", label: "Enquiries & Counsellor Leads", icon: "📩" },
      ],
    },
    {
      group: "Plans & Revenue",
      items: [{ id: "plans", label: "Plans, Coupons & Memberships", icon: "💳" }],
    },
    {
      group: "SEO, Content & Comms",
      items: [
        { id: "listing-seo", label: "Listing SEO Studio", icon: "🔍" },
        { id: "info-pages", label: "Info Pages (About, Privacy...)", icon: "📄" },
        { id: "email-broadcast", label: "Email Templates & Broadcast", icon: "📣" },
        { id: "blogs", label: "Blog Posts", icon: "✍️" },
      ],
    },
  ];

  const pal = siteCfg.colorPalette || PRESETS[0].palette;
  const bs = siteCfg.basicSettings || {};
  const es = siteCfg.emailSettings || {};
  const si = siteCfg.siteIdentity || {};

  return (
    <div className="min-h-screen bg-[#F5F3FA] text-slate-900">
      {/* Top ProEduServ-style Purple Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#4F1D85] px-5 py-3 text-white shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRailCollapsed(!railCollapsed)}
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
          >
            ☰
          </button>
          <span className="text-base font-black tracking-tight">VidyaVista</span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">SuperAdmin</span>
        </div>
        <div className="flex items-center gap-2.5">
          <a href={`${BACKEND_ORIGIN}/admin/`} target="_blank" rel="noopener noreferrer"
            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25">
            Django Admin ↗
          </a>
          <Link href="/" target="_blank" className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#4F1D85]">
            View Live Site ↗
          </Link>
          <button
            type="button"
            onClick={() => { clearToken(); router.replace("/admin/login"); }}
            className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Left Purple Sidebar Rail */}
        <aside className={`${railCollapsed ? "w-16" : "w-64"} shrink-0 bg-[#3B1366] text-white min-h-[calc(100vh-52px)] p-3 transition-all`}>
          {NAV_GROUPS.map((g) => (
            <div key={g.group} className="mb-4">
              {!railCollapsed && (
                <div className="px-2.5 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-200/70">
                  {g.group}
                </div>
              )}
              <div className="space-y-1">
                {g.items.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setTab(it.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                      tab === it.id ? "bg-white text-[#4F1D85] shadow-sm" : "text-purple-100 hover:bg-white/10"
                    }`}
                  >
                    <span>{it.icon}</span>
                    {!railCollapsed && <span className="truncate">{it.label}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-5 sm:p-7 max-w-[1440px]">
          {tab === "dashboard" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Total Schools", stats?.schools?.total ?? "4,600+"],
                  ["Active Enquiries", stats?.enquiries?.total ?? enquiries.length],
                  ["Registered Owners", usersData.owners.length || "—"],
                  ["Active Plans", plansData.plans.length || "—"],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
                    <div className="text-xs font-bold uppercase text-slate-500">{lbl}</div>
                    <div className="mt-2 text-2xl font-black text-[#4F1D85]">{typeof val === "object" && val !== null ? JSON.stringify(val) : val}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-[#4F1D85]">Quick Super Admin Shortcuts</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {[
                    ["Website Colour Palette", "Change site-wide colors & theme", "color-palette"],
                    ["Banner & Homepage", "Edit hero, states, cities & text", "homepage"],
                    ["Plans, Coupons & Memberships", "Manage plans, coupons & school plans", "plans"],
                    ["Owners & Passwords", "View & reset school owner passwords", "owners"],
                    ["Parents & Passwords", "View & reset parent passwords", "parents"],
                    ["Listing SEO Studio", "One-shot SEO + per-school edit", "listing-seo"],
                    ["Email & Broadcast", "Templates + state/city broadcast", "email-broadcast"],
                    ["Site Settings", "Logo, favicon, GST, phones & email", "site-settings"],
                  ].map(([title, desc, t]) => (
                    <button key={title} type="button" onClick={() => setTab(t as TabId)}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#4F1D85] hover:bg-purple-50/40 transition">
                      <div className="text-sm font-extrabold text-[#4F1D85]">{title}</div>
                      <div className="mt-1 text-xs text-slate-500">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "color-palette" && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-[#4F1D85]">Website Colour Palette</h2>
                  <p className="text-xs text-slate-500">Customize VidyaVista brand, navbar, footer, button and background colours live.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((pr) => (
                    <button key={pr.name} type="button"
                      onClick={() => setSiteCfg({ ...siteCfg, colorPalette: pr.palette })}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold hover:bg-purple-50">
                      {pr.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Primary Colour", "primary"],
                  ["Secondary Colour", "secondary"],
                  ["Accent Colour", "accent"],
                  ["Navbar Background", "navbarBg"],
                  ["Footer Background", "footerBg"],
                  ["Button Background", "buttonBg"],
                  ["Button Text", "buttonText"],
                  ["Page Background", "pageBg"],
                ].map(([lbl, k]) => (
                  <div key={k} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                    <input type="color" value={pal[k] || "#0A5C91"}
                      onChange={(e) => setSiteCfg({ ...siteCfg, colorPalette: { ...pal, [k]: e.target.value } })}
                      className="h-9 w-9 cursor-pointer rounded border" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold uppercase text-slate-500">{lbl}</div>
                      <input className="w-full text-xs font-mono outline-none" value={pal[k] || ""}
                        onChange={(e) => setSiteCfg({ ...siteCfg, colorPalette: { ...pal, [k]: e.target.value } })} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 p-5" style={{ backgroundColor: pal.pageBg }}>
                <div className="mb-3 rounded-lg px-4 py-2 text-xs font-bold border" style={{ backgroundColor: pal.navbarBg, color: pal.primary }}>
                  Navbar Preview — VidyaVista
                </div>
                <button type="button" className="rounded-xl px-4 py-2 text-xs font-bold shadow-sm"
                  style={{ backgroundColor: pal.buttonBg, color: pal.buttonText }}>
                  Primary Button Preview
                </button>
                <span className="ml-3 rounded-full px-3 py-1 text-xs font-bold text-white" style={{ backgroundColor: pal.accent }}>
                  Accent Badge
                </span>
                <div className="mt-3 rounded-lg px-4 py-2 text-xs text-white" style={{ backgroundColor: pal.footerBg }}>
                  Footer Preview — © {new Date().getFullYear()} {bs.domainName || "VidyaVista"}
                </div>
              </div>

              <div className="flex justify-end">
                <button type="button" disabled={busy} onClick={() => saveSiteCfg("colorPalette", pal, "Colour Palette saved & live!")}
                  className="rounded-xl bg-[#4F1D85] px-5 py-2.5 text-sm font-bold text-white">
                  {busy ? "Saving..." : "Save Colour Palette"}
                </button>
              </div>
            </div>
          )}

          {tab === "site-settings" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-black text-[#4F1D85]">Branding (Logo, Footer Logo &amp; Favicon)</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div><label className="text-xs font-bold text-slate-600">Site Name</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={si.siteName || ""} onChange={(e) => setSiteCfg({ ...siteCfg, siteIdentity: { ...si, siteName: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Header Logo URL</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={si.logoLight || ""} onChange={(e) => setSiteCfg({ ...siteCfg, siteIdentity: { ...si, logoLight: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Footer Logo URL</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={si.footerLogo || ""} onChange={(e) => setSiteCfg({ ...siteCfg, siteIdentity: { ...si, footerLogo: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Favicon URL</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={si.favicon || ""} onChange={(e) => setSiteCfg({ ...siteCfg, siteIdentity: { ...si, favicon: e.target.value } })} /></div>
                </div>
                <button type="button" onClick={() => saveSiteCfg("siteIdentity", si, "Branding saved!")} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save Branding</button>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-black text-[#4F1D85]">Basic Site Settings (Footer, Tax/GST &amp; Contact Numbers)</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div><label className="text-xs font-bold text-slate-600">Domain Name (Footer Auto-Year)</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.domainName || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, domainName: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Tax / GST (%)</label><input type="number" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.gstPercent ?? 18} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, gstPercent: Number(e.target.value) } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Boarding School Phone</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.boardingPhone || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, boardingPhone: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Day School Phone</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.dayPhone || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, dayPhone: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Play School Phone</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.playPhone || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, playPhone: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Listing Call Number</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.listingCallNumber || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, listingCallNumber: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Listing WhatsApp Number</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={bs.listingWhatsappNumber || ""} onChange={(e) => setSiteCfg({ ...siteCfg, basicSettings: { ...bs, listingWhatsappNumber: e.target.value } })} /></div>
                </div>
                <button type="button" onClick={() => saveSiteCfg("basicSettings", bs, "Basic settings saved!")} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save Basic Settings</button>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-black text-[#4F1D85]">Email Settings (To, From, Lead)</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div><label className="text-xs font-bold text-slate-600">From Email</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={es.fromEmail || ""} onChange={(e) => setSiteCfg({ ...siteCfg, emailSettings: { ...es, fromEmail: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">To Email</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={es.toEmail || ""} onChange={(e) => setSiteCfg({ ...siteCfg, emailSettings: { ...es, toEmail: e.target.value } })} /></div>
                  <div><label className="text-xs font-bold text-slate-600">Lead Email</label><input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={es.leadEmail || ""} onChange={(e) => setSiteCfg({ ...siteCfg, emailSettings: { ...es, leadEmail: e.target.value } })} /></div>
                </div>
                <button type="button" onClick={() => saveSiteCfg("emailSettings", es, "Email settings saved!")} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save Email Settings</button>
              </div>
            </div>
          )}

          {tab === "homepage" && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-xl font-black text-[#4F1D85]">Banner &amp; Text (Homepage Content)</h2>
                  <p className="text-xs text-slate-500">Edit Hero (with character limits), Top States &amp; Popular Cities images.</p>
                </div>
                <a href={`${BACKEND_ORIGIN}/admin/homepage-content/`} target="_blank" rel="noopener noreferrer"
                  className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-bold text-[#4F1D85]">
                  Open Full 23-Section Studio ↗
                </a>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Badge ({(hpCfg.hero?.badge || "").length}/35)</label>
                  <input maxLength={35} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={hpCfg.hero?.badge || ""}
                    onChange={(e) => setHpCfg({ ...hpCfg, hero: { ...(hpCfg.hero || {}), badge: e.target.value.slice(0, 35) } })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Title Line 1 ({(hpCfg.hero?.titleLine1 || "").length}/45)</label>
                  <input maxLength={45} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={hpCfg.hero?.titleLine1 || ""}
                    onChange={(e) => setHpCfg({ ...hpCfg, hero: { ...(hpCfg.hero || {}), titleLine1: e.target.value.slice(0, 45) } })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Title Line 2 ({(hpCfg.hero?.titleLine2 || "").length}/45)</label>
                  <input maxLength={45} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={hpCfg.hero?.titleLine2 || ""}
                    onChange={(e) => setHpCfg({ ...hpCfg, hero: { ...(hpCfg.hero || {}), titleLine2: e.target.value.slice(0, 45) } })} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Hero Subtitle ({(hpCfg.hero?.subtitle || "").length}/180)</label>
                <textarea rows={2} maxLength={180} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={hpCfg.hero?.subtitle || ""}
                  onChange={(e) => setHpCfg({ ...hpCfg, hero: { ...(hpCfg.hero || {}), subtitle: e.target.value.slice(0, 180) } })} />
              </div>
              <button type="button" onClick={async () => {
                setBusy(true);
                try {
                  await post("/sa/homepage/", { sectionKey: "hero", data: hpCfg.hero });
                  notify("Homepage Hero saved & live!");
                } finally { setBusy(false); }
              }} className="rounded-xl bg-[#4F1D85] px-5 py-2.5 text-sm font-bold text-white">Save Hero Content</button>
            </div>
          )}

          {tab === "schools" && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="text-xl font-black text-[#4F1D85]">All Schools ({schoolsList.length})</h2>
                <div className="flex gap-2">
                  <input className="rounded-lg border px-3 py-1.5 text-xs" placeholder="Search school or city..." value={schoolQ} onChange={(e) => setSchoolQ(e.target.value)} />
                  <button type="button" onClick={() => loadTab("schools")} className="rounded-lg bg-[#4F1D85] px-3 py-1.5 text-xs font-bold text-white">Search</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr className="border-b text-slate-500 uppercase"><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Type / Board</th><th className="py-2 pr-3">City / State</th><th className="py-2 pr-3">Featured</th></tr></thead>
                  <tbody className="divide-y">
                    {schoolsList.map((s: any) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-800">{s.name}</td>
                        <td className="py-2.5 pr-3">{s.type} • {s.board}</td>
                        <td className="py-2.5 pr-3">{s.city}{s.state ? `, ${s.state}` : ""}</td>
                        <td className="py-2.5 pr-3">{s.isFeatured ? "★ Featured" : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(tab === "owners" || tab === "parents") && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-xl font-black text-[#4F1D85]">
                {tab === "owners" ? `Registered School Owners (${usersData.owners.length})` : `Registered Parents (${usersData.parents.length})`}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-slate-500 uppercase">
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3">Email &amp; Mobile</th>
                      <th className="py-2 pr-3">{tab === "owners" ? "School" : "City"}</th>
                      <th className="py-2 pr-3">Current Password</th>
                      <th className="py-2 pr-3">Reset Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(tab === "owners" ? usersData.owners : usersData.parents).map((u: any) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-800">{u.name}</td>
                        <td className="py-2.5 pr-3"><div>{u.email}</div><div className="text-slate-500">{u.mobile || "—"}</div></td>
                        <td className="py-2.5 pr-3">{tab === "owners" ? (u.school_name || "—") : (u.city || "—")}</td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-emerald-700">{u.current_password || "Not cached (set below)"}</td>
                        <td className="py-2.5 pr-3">
                          <div className="flex gap-1.5">
                            <input className="w-28 rounded border px-2 py-1 text-xs" placeholder="New password" value={pwInputs[u.user_id] || ""}
                              onChange={(e) => setPwInputs({ ...pwInputs, [u.user_id]: e.target.value })} />
                            <button type="button" onClick={async () => {
                              const pw = (pwInputs[u.user_id] || "").trim();
                              if (pw.length < 6) { notify("6+ chars required"); return; }
                              await post("/sa/users/", { action: "reset_password", user_id: u.user_id, password: pw });
                              notify("Password updated & saved!");
                              loadTab(tab);
                            }} className="rounded bg-[#4F1D85] px-2.5 py-1 font-bold text-white">Set</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "enquiries" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-lg font-black text-[#4F1D85]">School Enquiries ({enquiries.length})</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-b text-slate-500 uppercase"><th className="py-2 pr-3">Parent</th><th className="py-2 pr-3">School</th><th className="py-2 pr-3">Class</th><th className="py-2 pr-3">Mobile</th></tr></thead>
                    <tbody className="divide-y">
                      {enquiries.map((e: any) => (
                        <tr key={e.id}><td className="py-2 pr-3 font-bold">{e.parentName}</td><td className="py-2 pr-3">{e.schoolName}</td><td className="py-2 pr-3">{e.className}</td><td className="py-2 pr-3">{e.mobile}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-lg font-black text-[#4F1D85]">Counsellor Form Leads ({usersData.counsellorLeads.length})</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-b text-slate-500 uppercase"><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Mobile</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">Class</th></tr></thead>
                    <tbody className="divide-y">
                      {usersData.counsellorLeads.map((cl: any) => (
                        <tr key={cl.id}><td className="py-2 pr-3 font-bold">{cl.name}</td><td className="py-2 pr-3">{cl.mobile}</td><td className="py-2 pr-3">{cl.city || "—"}</td><td className="py-2 pr-3">{cl.child_class || "—"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === "plans" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-xl font-black text-[#4F1D85]">Membership Plans ({plansData.plans.length})</h2>
                <div className="grid gap-2 sm:grid-cols-5">
                  <input className="rounded-lg border px-3 py-2 text-xs" placeholder="Plan Name" value={newPlan.name} onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })} />
                  <input type="number" className="rounded-lg border px-3 py-2 text-xs" placeholder="Price" value={newPlan.price} onChange={(e) => setNewPlan({ ...newPlan, price: e.target.value })} />
                  <input type="number" className="rounded-lg border px-3 py-2 text-xs" placeholder="Days" value={newPlan.validity_days} onChange={(e) => setNewPlan({ ...newPlan, validity_days: e.target.value })} />
                  <input type="number" className="rounded-lg border px-3 py-2 text-xs" placeholder="Leads" value={newPlan.leads_limit} onChange={(e) => setNewPlan({ ...newPlan, leads_limit: e.target.value })} />
                  <button type="button" onClick={async () => {
                    await post("/sa/plans-coupons/", { action: "create_plan", ...newPlan });
                    setNewPlan({ name: "", price: "9999", validity_days: "365", leads_limit: "100" });
                    notify("Plan added!");
                    loadTab("plans");
                  }} className="rounded-lg bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">+ Add Plan</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {plansData.plans.map((p: any) => (
                    <div key={p.id} className="rounded-xl border p-4 text-xs space-y-2">
                      <div className="flex justify-between font-extrabold text-[#4F1D85]"><span>{p.name}</span><span>₹{p.price}</span></div>
                      <div className="text-slate-500">{p.leads_limit} leads • {p.validity_days} days</div>
                      <button type="button" onClick={async () => { await post("/sa/plans-coupons/", { action: "toggle_plan", id: p.id }); loadTab("plans"); }}
                        className="rounded border px-2.5 py-1 font-bold">{p.is_active ? "Active (Deactivate)" : "Inactive (Activate)"}</button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-black text-[#4F1D85]">Coupons ({plansData.coupons.length})</h2>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className="rounded-lg border px-3 py-2 text-xs uppercase font-bold" placeholder="Coupon Code (e.g. SAVE20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} />
                  <input type="number" className="rounded-lg border px-3 py-2 text-xs" placeholder="Discount %" value={newCoupon.discount_percent} onChange={(e) => setNewCoupon({ ...newCoupon, discount_percent: e.target.value })} />
                  <button type="button" onClick={async () => {
                    await post("/sa/plans-coupons/", { action: "create_coupon", ...newCoupon });
                    setNewCoupon({ code: "", discount_percent: "15" });
                    notify("Coupon created!");
                    loadTab("plans");
                  }} className="rounded-lg bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">+ Add Coupon</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {plansData.coupons.map((c: any) => (
                    <div key={c.id} className="rounded-xl border p-3 flex items-center justify-between text-xs bg-slate-50">
                      <div><strong className="text-[#4F1D85]">{c.code}</strong> ({c.discount_percent}% off)</div>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={async () => { await post("/sa/plans-coupons/", { action: "toggle_coupon", id: c.id }); loadTab("plans"); }} className="rounded border bg-white px-2 py-1 font-bold">{c.is_active ? "On" : "Off"}</button>
                        <button type="button" onClick={async () => { await post("/sa/plans-coupons/", { action: "delete_coupon", id: c.id }); loadTab("plans"); }} className="rounded bg-rose-50 text-rose-600 px-2 py-1 font-bold">Del</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-lg font-black text-[#4F1D85]">School Memberships ({plansData.memberships.length})</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-b text-slate-500 uppercase"><th className="py-2 pr-3">School</th><th className="py-2 pr-3">Plan</th><th className="py-2 pr-3">Leads</th><th className="py-2 pr-3">Status</th></tr></thead>
                    <tbody className="divide-y">
                      {plansData.memberships.map((m: any) => (
                        <tr key={m.id}><td className="py-2 pr-3 font-bold">{m.school_name}</td><td className="py-2 pr-3 text-[#4F1D85] font-semibold">{m.plan_name}</td><td className="py-2 pr-3">{m.leads_used}/{m.leads_limit}</td><td className="py-2 pr-3 uppercase font-bold">{m.status}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === "listing-seo" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-xl font-black text-[#4F1D85]">One-Shot Default SEO Templates</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-slate-600">Listing SEO Title Template</label>
                    <input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={seoData.templates?.global?.metaTitleTemplate || ""}
                      onChange={(e) => setSeoData({ ...seoData, templates: { ...seoData.templates, global: { ...(seoData.templates?.global || {}), metaTitleTemplate: e.target.value } } })} />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">Listing Meta Description Template</label>
                    <input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={seoData.templates?.global?.metaDescriptionTemplate || ""}
                      onChange={(e) => setSeoData({ ...seoData, templates: { ...seoData.templates, global: { ...(seoData.templates?.global || {}), metaDescriptionTemplate: e.target.value } } })} />
                  </div>
                </div>
                <div className="rounded-xl border bg-slate-50 p-3 text-xs">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Live Google Preview</div>
                  <div className="text-sm font-bold text-blue-800">{(seoData.templates?.global?.metaTitleTemplate || "").replace("{type}", "Boarding").replace("{location}", "India").replace("{year}", "2027-28")}</div>
                  <div className="text-slate-600">{(seoData.templates?.global?.metaDescriptionTemplate || "").replace("{type}", "Boarding").replace("{location}", "India").replace("{count}", "120")}</div>
                </div>
                <button type="button" onClick={async () => {
                  await post("/sa/listing-seo/", { action: "save_template", templateKey: "global", data: seoData.templates?.global });
                  notify("One-Shot SEO template saved!");
                }} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save One-Shot Template</button>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <h2 className="text-lg font-black text-[#4F1D85]">Schools SEO &amp; Content ({seoData.schools?.total || 0})</h2>
                  <div className="flex gap-2">
                    <input className="rounded-lg border px-3 py-1.5 text-xs" placeholder="Search school..." value={schoolQ} onChange={(e) => setSchoolQ(e.target.value)} />
                    <button type="button" onClick={() => loadTab("listing-seo")} className="rounded-lg bg-[#4F1D85] px-3 py-1.5 text-xs font-bold text-white">Search</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-b text-slate-500 uppercase"><th className="py-2 pr-3">School</th><th className="py-2 pr-3">City</th><th className="py-2 pr-3">SEO Title</th><th className="py-2 pr-3">Action</th></tr></thead>
                    <tbody className="divide-y">
                      {(seoData.schools?.items || []).map((s: any) => (
                        <tr key={s.id}>
                          <td className="py-2 pr-3 font-bold">{s.name}</td>
                          <td className="py-2 pr-3">{s.city}</td>
                          <td className="py-2 pr-3 text-slate-500">{s.seoTitle || "(Default template)"}</td>
                          <td className="py-2 pr-3"><button type="button" onClick={() => setEditingSchoolSeo({ ...s })} className="rounded bg-[#4F1D85] px-2.5 py-1 font-bold text-white">Edit SEO</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {editingSchoolSeo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                  <div className="w-full max-w-2xl rounded-2xl bg-white p-6 space-y-3 max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center">
                      <h3 className="text-base font-black text-[#4F1D85]">Edit: {editingSchoolSeo.name}</h3>
                      <button type="button" onClick={() => setEditingSchoolSeo(null)} className="text-sm font-bold">✕</button>
                    </div>
                    <input className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="SEO Title" value={editingSchoolSeo.seoTitle || ""} onChange={(e) => setEditingSchoolSeo({ ...editingSchoolSeo, seoTitle: e.target.value })} />
                    <textarea rows={2} className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="SEO Description" value={editingSchoolSeo.seoDescription || ""} onChange={(e) => setEditingSchoolSeo({ ...editingSchoolSeo, seoDescription: e.target.value })} />
                    <input className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="Hero Title" value={editingSchoolSeo.heroTitle || ""} onChange={(e) => setEditingSchoolSeo({ ...editingSchoolSeo, heroTitle: e.target.value })} />
                    <textarea rows={2} className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="Hero Description" value={editingSchoolSeo.heroDescription || ""} onChange={(e) => setEditingSchoolSeo({ ...editingSchoolSeo, heroDescription: e.target.value })} />
                    <textarea rows={3} className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="About School" value={editingSchoolSeo.about || ""} onChange={(e) => setEditingSchoolSeo({ ...editingSchoolSeo, about: e.target.value })} />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setEditingSchoolSeo(null)} className="rounded-lg border px-3 py-1.5 text-xs font-bold">Cancel</button>
                      <button type="button" onClick={async () => {
                        await post("/sa/listing-seo/", { action: "save_school_seo", id: editingSchoolSeo.id, data: editingSchoolSeo });
                        setEditingSchoolSeo(null);
                        notify("School SEO & Content saved!");
                        loadTab("listing-seo");
                      }} className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white">Save</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "info-pages" && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="text-xl font-black text-[#4F1D85]">Info Pages (About, Privacy, Terms, Guides)</h2>
                <a href={`${BACKEND_ORIGIN}/admin/cms-pages-studio/`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-bold text-[#4F1D85]">Open Rich Editor Studio ↗</a>
              </div>
              <div className="flex flex-wrap gap-2">
                {infoPages.meta.map((m: any) => (
                  <button key={m.slug} type="button" onClick={() => setActiveInfoSlug(m.slug)}
                    className={`rounded-full px-3 py-1 text-xs font-bold border ${activeInfoSlug === m.slug ? "bg-[#4F1D85] text-white border-[#4F1D85]" : "bg-slate-50 text-slate-700"}`}>
                    {m.label}
                  </button>
                ))}
              </div>
              {infoPages.pages[activeInfoSlug] && (
                <div className="space-y-3 pt-2">
                  <input className="w-full rounded-lg border px-3 py-2 text-sm font-bold" value={infoPages.pages[activeInfoSlug]?.hero?.heading || ""}
                    onChange={(e) => setInfoPages({ ...infoPages, pages: { ...infoPages.pages, [activeInfoSlug]: { ...infoPages.pages[activeInfoSlug], hero: { ...infoPages.pages[activeInfoSlug].hero, heading: e.target.value } } } })} />
                  <input className="w-full rounded-lg border px-3 py-2 text-sm" value={infoPages.pages[activeInfoSlug]?.hero?.subtitle || ""}
                    onChange={(e) => setInfoPages({ ...infoPages, pages: { ...infoPages.pages, [activeInfoSlug]: { ...infoPages.pages[activeInfoSlug], hero: { ...infoPages.pages[activeInfoSlug].hero, subtitle: e.target.value } } } })} />
                  <button type="button" onClick={async () => {
                    await post("/sa/info-pages/", { slug: activeInfoSlug, config: infoPages.pages[activeInfoSlug] });
                    notify(`Saved ${activeInfoSlug}!`);
                  }} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save Page</button>
                </div>
              )}
            </div>
          )}

          {tab === "email-broadcast" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-black text-[#4F1D85]">Email Templates</h2>
                  <a href={`${BACKEND_ORIGIN}/admin/email-templates-studio/`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-bold text-[#4F1D85]">Open Word-Style Editor ↗</a>
                </div>
                <div className="grid gap-4 md:grid-cols-[220px_1fr]">
                  <div className="space-y-1">
                    {Object.keys(emailBc.templates).map((k) => (
                      <button key={k} type="button" onClick={() => setActiveTplKey(k)}
                        className={`w-full text-left rounded-lg px-3 py-2 text-xs font-bold border ${activeTplKey === k ? "bg-purple-50 border-purple-300 text-[#4F1D85]" : "bg-white"}`}>
                        {emailBc.templates[k]?.name || k}
                      </button>
                    ))}
                  </div>
                  {emailBc.templates[activeTplKey] && (
                    <div className="space-y-3">
                      <input className="w-full rounded-lg border px-3 py-2 text-sm font-semibold" value={emailBc.templates[activeTplKey].subject || ""}
                        onChange={(e) => setEmailBc({ ...emailBc, templates: { ...emailBc.templates, [activeTplKey]: { ...emailBc.templates[activeTplKey], subject: e.target.value } } })} />
                      <textarea rows={6} className="w-full rounded-lg border px-3 py-2 text-xs" value={emailBc.templates[activeTplKey].body || ""}
                        onChange={(e) => setEmailBc({ ...emailBc, templates: { ...emailBc.templates, [activeTplKey]: { ...emailBc.templates[activeTplKey], body: e.target.value } } })} />
                      <button type="button" onClick={async () => {
                        await post("/sa/email-broadcast/", { action: "save_templates", templates: emailBc.templates });
                        notify("Email Templates saved!");
                      }} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Save Templates</button>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-black text-[#4F1D85]">Broadcast Promotion Emails</h2>
                <div className="grid gap-3 sm:grid-cols-4">
                  <select className="rounded-lg border px-3 py-2 text-xs font-bold" value={bcForm.audience} onChange={(e) => setBcForm({ ...bcForm, audience: e.target.value })}>
                    <option value="both">Both (Owners + Parents)</option>
                    <option value="owners">Owners Only</option>
                    <option value="parents">Parents Only</option>
                  </select>
                  <select className="rounded-lg border px-3 py-2 text-xs" value={bcForm.state} onChange={(e) => setBcForm({ ...bcForm, state: e.target.value })}>
                    <option value="">All States</option>
                    {emailBc.states.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select className="rounded-lg border px-3 py-2 text-xs" value={bcForm.city} onChange={(e) => setBcForm({ ...bcForm, city: e.target.value })}>
                    <option value="">All Cities</option>
                    {emailBc.cities.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="rounded-lg border px-3 py-2 text-xs font-bold" value={bcForm.templateKey} onChange={(e) => setBcForm({ ...bcForm, templateKey: e.target.value })}>
                    <option value="">-- Select Template --</option>
                    {Object.keys(emailBc.templates).map((k) => <option key={k} value={k}>{emailBc.templates[k]?.name || k}</option>)}
                  </select>
                </div>
                <button type="button" disabled={!bcForm.templateKey} onClick={async () => {
                  const res = await post<any>("/sa/email-broadcast/", { action: "send_broadcast", ...bcForm });
                  notify(`Broadcast sent to ${res?.sent || 0} recipients!`);
                }} className="rounded-xl bg-[#EC0E58] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                  Send Broadcast
                </button>
              </div>
            </div>
          )}

          {tab === "blogs" && (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-black text-[#4F1D85]">Blog Posts ({blogs.length})</h2>
                <a href={`${BACKEND_ORIGIN}/admin/schools/blogpost/`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-bold text-[#4F1D85]">Open Word Blog Editor ↗</a>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className="rounded-lg border px-3 py-2 text-xs font-bold" placeholder="Blog Title" value={blogForm.title} onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })} />
                <input className="rounded-lg border px-3 py-2 text-xs" placeholder="Category" value={blogForm.category} onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })} />
                <input className="rounded-lg border px-3 py-2 text-xs" placeholder="SEO Title" value={blogForm.meta_title} onChange={(e) => setBlogForm({ ...blogForm, meta_title: e.target.value })} />
                <input className="rounded-lg border px-3 py-2 text-xs" placeholder="SEO Description" value={blogForm.meta_description} onChange={(e) => setBlogForm({ ...blogForm, meta_description: e.target.value })} />
              </div>
              <textarea rows={4} className="w-full rounded-lg border px-3 py-2 text-xs" placeholder="Article body..." value={blogForm.body} onChange={(e) => setBlogForm({ ...blogForm, body: e.target.value })} />
              <button type="button" onClick={async () => {
                await post("/sa/blogs/", { action: "save", ...blogForm });
                setBlogForm({ id: null, title: "", category: "Choosing a school", excerpt: "", body: "", meta_title: "", meta_description: "", is_published: true });
                notify("Blog saved!");
                loadTab("blogs");
              }} className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">Save Blog Post</button>
              <div className="divide-y pt-2">
                {blogs.map((b: any) => (
                  <div key={b.id} className="flex items-center justify-between py-2 text-xs">
                    <div><strong>{b.title}</strong> <span className="text-slate-500">({b.category})</span></div>
                    <button type="button" onClick={() => setBlogForm(b)} className="rounded border px-2.5 py-1 font-bold">Edit</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
