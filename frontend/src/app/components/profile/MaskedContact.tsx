"use client";

import { useState } from "react";
import { maskEmailAddress, maskPhoneNumber } from "../../lib/siteSettings";

export function MaskedPhone({ phone, mask, maskLabel }: { phone: string; mask: boolean; maskLabel?: string }) {
  const [revealed, setRevealed] = useState(false);
  if (!mask || revealed) {
    return (
      <a href={`tel:${phone.replace(/\D/g, "")}`} className="mt-2 block font-bold text-[#0B2A47] hover:text-[#0A7BBF]">
        {phone}
      </a>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span className="font-mono font-bold text-[#0B2A47]">{maskPhoneNumber(phone)}</span>
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="rounded-md bg-[#E1F1FA] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91] hover:bg-[#CBE7F7] transition cursor-pointer"
        title={maskLabel || "Click to reveal"}
      >
        Show Number
      </button>
    </div>
  );
}

export function MaskedEmail({ email, mask, maskLabel }: { email: string; mask: boolean; maskLabel?: string }) {
  const [revealed, setRevealed] = useState(false);
  if (!mask || revealed) {
    return (
      <a href={`mailto:${email}`} className="mt-2 block break-all font-bold text-[#0B2A47] hover:text-[#0A7BBF]">
        {email}
      </a>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span className="font-mono font-bold text-[#0B2A47]">{maskEmailAddress(email)}</span>
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="rounded-md bg-[#E1F1FA] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91] hover:bg-[#CBE7F7] transition cursor-pointer"
        title={maskLabel || "Click to reveal"}
      >
        Show Email
      </button>
    </div>
  );
}
