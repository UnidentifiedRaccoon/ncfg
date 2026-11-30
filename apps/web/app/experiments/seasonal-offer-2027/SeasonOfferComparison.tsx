"use client";

import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";

const versions = [
  {
    id: "current",
    title: "Осень 2026",
    status: "Действующая страница",
    href: "/companies/season-offer",
  },
  {
    id: "draft",
    title: "2027 год",
    status: "Новая версия",
    href: "/experiments/seasonal-offer-2027/preview",
  },
] as const;

export function SeasonOfferComparison() {
  const [activeVersion, setActiveVersion] = useState<(typeof versions)[number]["id"]>("draft");

  return (
    <main className="flex h-dvh min-h-96 flex-col gap-3 bg-slate-100 p-3 sm:p-4">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link
          href="/experiments"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Эксперименты
        </Link>
        <h1 className="text-lg font-semibold tracking-tight text-primary sm:text-xl">
          Сравнение сезонных оферов
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-2 lg:hidden" role="group" aria-label="Выбор версии">
        {versions.map(({ id, title }) => (
          <Button
            key={id}
            type="button"
            variant="secondary"
            className="text-primary aria-pressed:bg-primary aria-pressed:text-white"
            aria-pressed={activeVersion === id}
            aria-controls={`season-offer-${id}`}
            onClick={() => setActiveVersion(id)}
          >
            {title}
          </Button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
        {versions.map(({ id, title, status, href }) => (
          <section
            key={id}
            id={`season-offer-${id}`}
            aria-labelledby={`season-offer-${id}-heading`}
            className={cn(
              "min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white lg:flex",
              activeVersion === id ? "flex" : "hidden",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-3 sm:px-4">
              <h2 id={`season-offer-${id}-heading`} className="py-2 text-sm font-semibold text-primary">
                {title}{" "}
                <span className="ml-2 font-normal text-muted">{status}</span>
              </h2>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={`Открыть отдельно: ${status.toLowerCase()}, ${title}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary hover:underline"
              >
                Открыть отдельно
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <iframe
              src={href}
              title={`${status} — ${title}`}
              referrerPolicy="no-referrer"
              className="min-h-0 w-full flex-1 border-0"
            />
          </section>
        ))}
      </div>
    </main>
  );
}
