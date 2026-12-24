"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HigherEdListingPanel from "./HigherEdListingPanel";
import { type HigherEdSection } from "../lib/collegesApi";

type Props = {
  children: ReactNode;
};

export default function UnifiedSchoolsShell({ children }: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const rawType = (params.get("type") || params.get("category") || "").trim().toLowerCase();

  const urlHigherEd: HigherEdSection | null =
    rawType.includes("engineering") || rawType === "btech"
      ? "engineering"
      : rawType.includes("management") || rawType === "mba" || rawType === "pgdm"
        ? "management"
        : null;

  const [mode, setMode] = useState<"schools" | HigherEdSection>(urlHigherEd || "schools");

  useEffect(() => {
    setMode(urlHigherEd || "schools");
  }, [urlHigherEd]);

  const handleSwitch = (cat: "all" | "boarding" | "day" | "engineering" | "management") => {
    if (cat === "engineering") {
      setMode("engineering");
      router.push("/schools?type=Engineering");
    } else if (cat === "management") {
      setMode("management");
      router.push("/schools?type=Management");
    } else if (cat === "boarding") {
      setMode("schools");
      router.push("/schools?type=Boarding+School");
    } else if (cat === "day") {
      setMode("schools");
      router.push("/schools?type=Day+School");
    } else {
      setMode("schools");
      router.push("/schools");
    }
  };

  if (mode === "engineering" || mode === "management") {
    return <HigherEdListingPanel initialSection={mode} onSwitchCategory={handleSwitch} />;
  }

  return (
    <div>
      {/* Quick Category Bar on /schools so visitors can jump directly between Schools, Engineering & Management */}
      <div className="border-b border-[#E1E7EE] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2.5 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]">
              Browse Category:
            </span>
            <button
              type="button"
              onClick={() => handleSwitch("all")}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                !rawType ? "bg-[#0B2A47] text-white" : "bg-[#F1F8FC] text-[#0B2A47] hover:bg-[#0795DC] hover:text-white"
              }`}
            >
              All Schools
            </button>
            <button
              type="button"
              onClick={() => handleSwitch("boarding")}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                rawType.includes("boarding") ? "bg-[#0B2A47] text-white" : "bg-[#F1F8FC] text-[#0B2A47] hover:bg-[#0795DC] hover:text-white"
              }`}
            >
              Boarding Schools
            </button>
            <button
              type="button"
              onClick={() => handleSwitch("day")}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                rawType === "day" || rawType === "day school" ? "bg-[#0B2A47] text-white" : "bg-[#F1F8FC] text-[#0B2A47] hover:bg-[#0795DC] hover:text-white"
              }`}
            >
              Day Schools
            </button>
            <button
              type="button"
              onClick={() => handleSwitch("engineering")}
              className="rounded-full border border-[#0795DC]/30 bg-[#EEF8FE] px-3.5 py-1 text-xs font-extrabold text-[#0795DC] transition hover:bg-[#0795DC] hover:text-white"
            >
              Engineering Colleges
            </button>
            <button
              type="button"
              onClick={() => handleSwitch("management")}
              className="rounded-full border border-[#EC0E58]/30 bg-[#FFF2F6] px-3.5 py-1 text-xs font-extrabold text-[#EC0E58] transition hover:bg-[#EC0E58] hover:text-white"
            >
              Management Colleges
            </button>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
