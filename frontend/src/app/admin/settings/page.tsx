"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, api, post, put, setToken } from "../_lib/api";
import { fmtDate } from "../_lib/constants";
import { useAdmin } from "../_components/AdminShell";
import { Card, Field, PageHeader, Spinner, btn, inputCls, useToast } from "../_components/ui";
import { API_URL } from "../../lib/api";

export default function Settings() {
  const admin = useAdmin();
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [vcLimit, setVcLimit] = useState<number>(20);
  const [vcUpdatedAt, setVcUpdatedAt] = useState<string | null>(null);
  const [vcUpdatedBy, setVcUpdatedBy] = useState<string>("");
  const [viewLimitInput, setViewLimitInput] = useState<string>("20");
  const [vcBusy, setVcBusy] = useState(false);
  const [vcError, setVcError] = useState("");

  useEffect(() => {
    api<{ ip_daily_limit: number; updated_at: string | null; updated_by?: string }>("/view-count-settings/")
      .then((d) => {
        setVcLimit(d.ip_daily_limit ?? 20);
        setViewLimitInput(String(d.ip_daily_limit ?? 20));
        setVcUpdatedAt(d.updated_at || null);
        setVcUpdatedBy(d.updated_by || "");
      })
      .catch(() => {});
  }, []);

  async function saveViewLimit(e: FormEvent) {
    e.preventDefault();
    const trimmed = viewLimitInput.trim();
    if (!/^\d+$/.test(trimmed)) {
      setVcError("Enter a whole number between 1 and 1000.");
      return;
    }
    const num = Number(trimmed);
    if (num < 1 || num > 1000) {
      setVcError("Limit must be between 1 and 1000.");
      return;
    }
    setVcBusy(true);
    setVcError("");
    try {
      const d = await put<{ ip_daily_limit: number; updated_at: string | null; updated_by?: string }>("/view-count-settings/", { ip_daily_limit: num });
      setVcLimit(d.ip_daily_limit);
      setViewLimitInput(String(d.ip_daily_limit));
      setVcUpdatedAt(d.updated_at || null);
      setVcUpdatedBy(d.updated_by || "");
      toast.success(`IP daily view limit updated to ${d.ip_daily_limit}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save view limit";
      setVcError(msg);
      toast.error(msg);
    } finally {
      setVcBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!cur) er.currentPassword = "Enter your current password";
    if (next.length < 8) er.newPassword = "Minimum 8 characters";
    else if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) er.newPassword = "Use letters and numbers";
    if (again !== next) er.again = "Passwords do not match";
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      const r = await post<{ token: string }>("/auth/change-password", { currentPassword: cur, newPassword: next });
      setToken(r.token); // old tokens are invalid now, keep this session alive
      setCur(""); setNext(""); setAgain("");
      toast.success("Password updated");
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields); toast.error(err.message); }
    } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Your account and security." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-base font-extrabold">Account</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div><dt className="text-xs font-bold uppercase tracking-wide text-[#8896A6]">Name</dt><dd className="mt-0.5 font-semibold">{admin?.name}</dd></div>
            <div><dt className="text-xs font-bold uppercase tracking-wide text-[#8896A6]">Email</dt><dd className="mt-0.5 font-semibold">{admin?.email}</dd></div>
            <div><dt className="text-xs font-bold uppercase tracking-wide text-[#8896A6]">Last login</dt><dd className="mt-0.5 font-semibold">{admin?.lastLoginAt ? fmtDate(admin.lastLoginAt) : "—"}</dd></div>
            <div><dt className="text-xs font-bold uppercase tracking-wide text-[#8896A6]">API</dt><dd className="mt-0.5 break-all font-mono text-xs text-[#5C6A7B]">{API_URL}</dd></div>
          </dl>
          <p className="mt-5 rounded-xl bg-[#F6FAFD] p-3 text-xs text-[#5C6A7B]">To add another admin, run <code className="font-bold">python manage.py createsuperuser</code> in the backend folder (or add a user with “Staff status” in the Django admin).</p>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-extrabold">Change password</h2>
          <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
            <Field label="Current password" error={errors.currentPassword}><input type="password" autoComplete="current-password" className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
            <Field label="New password" error={errors.newPassword} hint="At least 8 characters, with letters and numbers"><input type="password" autoComplete="new-password" className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} /></Field>
            <Field label="Repeat new password" error={errors.again}><input type="password" autoComplete="new-password" className={inputCls} value={again} onChange={(e) => setAgain(e.target.value)} /></Field>
            <button className={btn.primary} disabled={busy}>{busy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />} Update password</button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold">View Count &amp; Anti-Spam IP Limit</h2>
              <p className="mt-1 text-xs text-[#5C6A7B]">
                Every visitor receives a 1-year httpOnly <code>vid</code> cookie (max 1 view/post/day). Set the maximum counted views allowed per IP per post per day (applies immediately without server restart).
              </p>
            </div>
            <div className="rounded-xl border border-[#CBE7F8] bg-[#EEF6FC] px-4 py-2.5 text-right text-xs">
              <div className="font-extrabold text-[#0A5C91]">Current Limit: {vcLimit} views / IP / post / day</div>
              <div className="mt-0.5 text-[11px] text-[#5C6A7B]">
                Last Updated: {vcUpdatedAt ? fmtDate(vcUpdatedAt) : "Default (Not modified yet)"}
                {vcUpdatedBy ? ` · by ${vcUpdatedBy}` : ""}
              </div>
            </div>
          </div>
          <form onSubmit={saveViewLimit} className="mt-4 flex flex-wrap items-end gap-3" noValidate>
            <div className="w-60">
              <Field label="Daily IP limit (1 – 1000)" error={vcError}>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  className={inputCls}
                  value={viewLimitInput}
                  onChange={(e) => {
                    setViewLimitInput(e.target.value);
                    setVcError("");
                  }}
                />
              </Field>
            </div>
            <button type="submit" className={btn.primary} disabled={vcBusy}>
              {vcBusy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />} Save IP limit
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
