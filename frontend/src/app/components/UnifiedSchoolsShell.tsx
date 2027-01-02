"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HigherEdListingPanel from "./HigherEdListingPanel";
import type { HigherEdSection } from "../lib/collegesApi";

export default function UnifiedSchoolsShell({
  children,
  schoolsFooter,
  initialType,
  initialState,
  initialCity,
}: {
  children: ReactNode;
  schoolsFooter?: ReactNode;
  initialType?: string;
  initialState?: string;
  initialCity?: string;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const rawType = (params.get("type") || params.get("category") || initialType || "").trim().toLowerCase();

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
    return (
      <HigherEdListingPanel
        initialSection={mode}
        initialState={initialState}
        initialCity={initialCity}
        onSwitchCategory={handleSwitch}
      />
    );
  }

  return (
    <div>
      {children}
      {schoolsFooter}
    </div>
  );
}
