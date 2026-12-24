"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_PREF, PREF_EVENT, readPreference, savePreference, type SchoolTypeLabel } from "../../lib/preferences";
import { openLocationPicker } from "../../lib/places";

const schoolTypes: SchoolTypeLabel[] = [
  "Boarding Schools",
  "Day Schools",
  "Engineering Colleges",
  "Management Colleges",
];

export default function QuickSearch() {
  const router = useRouter();
  const [selected, setSelected] = useState<SchoolTypeLabel>(DEFAULT_PREF.type);
  const [location, setLocation] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const sync = () => {
      const saved = readPreference();
      if (saved) {
        setSelected(saved.type);
        setLocation(saved.location);
      }
    };
    sync();
    window.addEventListener(PREF_EVENT, sync);
    return () => window.removeEventListener(PREF_EVENT, sync);
  }, []);

  const pick = (type: SchoolTypeLabel) => {
    setSelected(type);
    savePreference({ type, location: "" });
    openLocationPicker(type);
  };

  function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mappedType =
      selected === "Engineering Colleges"
        ? "Engineering"
        : selected === "Management Colleges"
        ? "Management"
        : selected;
    const isStateLoc =
      selected === "Boarding Schools" ||
      selected === "Engineering Colleges" ||
      selected === "Management Colleges";
    const q = new URLSearchParams({ type: mappedType });
    if (location) q.set(isStateLoc ? "state" : "city", location);
    if (query.trim()) q.set("q", query.trim());
    router.push(`/schools?${q.toString()}`);
  }

  return (
    <div className="rounded-2xl border border-[#DCE5EE] bg-white p-6 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-[#0B2A47]">Start with your category &amp; location</p>
          <p className="text-sm text-[#5C6A7B]">
            Pick Day Schools (by city) or Boarding, Engineering &amp; Management (by state).
          </p>
        </div>
        <button
          type="button"
          onClick={() => openLocationPicker(selected)}
          className="text-sm font-extrabold text-[#0A5C91] underline underline-offset-4 hover:text-[#EC0E58]"
        >
          {location ? `Selected: ${location} (change)` : "Choose location"}
        </button>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Category">
        {schoolTypes.map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={selected === type}
            onClick={() => pick(type)}
            className={`rounded-xl border px-3 py-3 text-left text-xs sm:text-sm font-bold transition ${
              selected === type
                ? "border-[#0B2A47] bg-[#0B2A47] text-white"
                : "border-[#D6DDE5] bg-[#F6FAFD] text-[#0B2A47] hover:border-[#0795DC]"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Search by school, college, city, or board</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Or type a school, college, city, or course..."
            className="w-full rounded-xl border border-[#D6DDE5] bg-[#F6FAFD] px-4 py-3 text-sm text-[#0B2A47] outline-none placeholder:text-[#788898] focus:border-[#0795DC] focus:bg-white"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl bg-[#EC0E58] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#B30E49]"
        >
          Show options
        </button>
      </form>
    </div>
  );
}
