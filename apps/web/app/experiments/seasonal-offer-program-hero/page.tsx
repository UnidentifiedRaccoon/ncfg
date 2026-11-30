import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/shared/ui/Container";

import { onest, ProgramHero } from "./ProgramHero";

export const metadata: Metadata = {
  title: "Hero с материалами программы | Эксперименты НЦФГ",
  description: "Варианты первого экрана годовой программы финансовой грамотности на 2027 год.",
  robots: { index: false, follow: false },
};

const layouts = [
  { id: "route", label: "Маршрут программы" },
  { id: "below", label: "Материалы снизу" },
  { id: "side", label: "Материалы справа" },
] as const;

export default async function ProgramHeroExperimentPage({
  searchParams,
}: {
  searchParams: Promise<{ layout?: string | string[] }>;
}) {
  const { layout } = await searchParams;
  const selected = layouts.find(({ id }) => id === layout) ?? layouts[0];
  const activeLayout = selected.id;

  const layoutLinks = layouts.map(({ id, label }) => (
    <Link
      key={id}
      href={`?layout=${id}`}
      scroll={false}
      aria-current={activeLayout === id ? "page" : undefined}
      className="inline-flex min-h-11 items-center justify-center rounded-lg px-2.5 text-center text-sm font-semibold text-primary hover:bg-white aria-[current=page]:bg-primary aria-[current=page]:text-white"
    >
      {label}
    </Link>
  ));

  return (
    <main className={`${onest.className} min-h-dvh bg-[#eef3f6]`}>
      <header className="border-b border-border bg-white">
        <Container className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
          <Link
            href="/experiments"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Эксперименты
          </Link>
          <p className="hidden text-sm text-muted lg:block">Hero офера 2027</p>
          <details key={activeLayout} className="relative z-10 ml-auto sm:hidden">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-primary">
              {selected.id === "route" ? "Маршрут" : selected.label}
            </summary>
            <nav aria-label="Компоновки первого экрана" className="absolute right-0 grid w-52 rounded-xl border border-border bg-white p-1 shadow-md">
              {layoutLinks}
            </nav>
          </details>
          <nav aria-label="Компоновки первого экрана" className="ml-auto hidden gap-1 rounded-xl bg-slate-100 p-1 sm:flex">
            {layoutLinks}
          </nav>
        </Container>
      </header>

      <ProgramHero layout={activeLayout} actionHref="/experiments/seasonal-offer-2027/preview#lead-form" />
    </main>
  );
}
