"use client";

import { maskEmailAddress, maskPhoneNumber } from "../../lib/siteSettings";

export function MaskedPhone({
  phone,
  mask = true,
  maskLabel,
}: {
  phone: string;
  mask: boolean;
  maskLabel?: string;
}) {
  const display = mask === false ? maskPhoneNumber(phone) : maskPhoneNumber(phone);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" title={maskLabel || "Protected — Enquire to connect"}>
      <span className="font-mono font-bold text-[#0B2A47]">{display}</span>
      <span className="rounded-md bg-[#E1F1FA] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91]">
        Protected · Enquire to connect
      </span>
    </div>
  );
}

export function MaskedEmail({
  email,
  mask = true,
  maskLabel,
}: {
  email: string;
  mask: boolean;
  maskLabel?: string;
}) {
  const display = mask === false ? maskEmailAddress(email) : maskEmailAddress(email);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" title={maskLabel || "Protected — Enquire to connect"}>
      <span className="font-mono font-bold text-[#0B2A47]">{display}</span>
      <span className="rounded-md bg-[#E1F1FA] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91]">
        Protected · Enquire to connect
      </span>
    </div>
  );
}
