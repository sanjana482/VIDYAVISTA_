"use client";

import type { School } from "../data/schools";
import { badgeStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

const filters = [
  { number: "01", title: "Annual fee band", text: "Parents usually start with a ceiling, then drop schools that sit above it." },
  { number: "02", title: "Board fit", text: "CBSE for transfers, ICSE for depth, IB when the family may move countries." },
  { number: "03", title: "Commute or campus", text: "Day schools are filtered by locality. Boarding searches start from the state." },
  { number: "04", title: "Admission date", text: "A strong school with a closed window is less useful than an open one this month." },
];

export default function ParentVoices({ list, config }: { list?: School[]; config?: HomepageConfig["howFamiliesDecide"] }) {
  if (config?.visible === false) return null;
  const steps = config?.steps && config.steps.length > 0
    ? config.steps.map((s, i) => ({ number: s.number || `0${i + 1}`, title: s.title, text: s.description }))
    : filters;

  return (
    <section className="bg-[#172433] py-12 text-white sm:py-16" style={sectionBgStyle(config?.style)}>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F3C7B2]" style={badgeStyle(config?.style)}>
          {config?.badge || "How families decide"}
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-medium tracking-tight sm:text-4xl" style={headingStyle(config?.style)}>
          {config?.title || "The same four questions, every city."}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((item, i) => (
            <article key={item.title + i} className="rounded-[24px] border border-white/10 bg-white/5 p-5">
              <p className="font-heading text-3xl text-[#F3C7B2]">{item.number || `0${i + 1}`}</p>
              <h3 className="mt-4 text-lg font-semibold" style={headingStyle(config?.style)}>{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/70" style={subtextStyle(config?.style)}>{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
