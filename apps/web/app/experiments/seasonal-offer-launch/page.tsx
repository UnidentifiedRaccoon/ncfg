import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/shared/ui/Container";

import toolbar from "../seasonal-offer-topics/topics.module.css";
import { LaunchSteps } from "./LaunchSteps";

export const metadata: Metadata = {
  title: "Три шага до первого вебинара | Эксперименты НЦФГ",
  robots: { index: false, follow: false },
};

const layouts = [
  { id: "spread", label: "Разворот" },
  { id: "route", label: "Маршрут" },
] as const;

export default async function LaunchLab({ searchParams }: {
  searchParams: Promise<{ layout?: string | string[] }>;
}) {
  const { layout } = await searchParams;
  const active = layouts.find(({ id }) => id === layout)?.id ?? "spread";

  return (
    <main>
      <header className={toolbar.toolbar}>
        <Container className={toolbar.bar}>
          <Link href="/experiments"><ArrowLeft size={16} />Эксперименты</Link>
          <nav aria-label="Варианты блока запуска">
            {layouts.map(({ id, label }) => (
              <Link key={id} href={`?layout=${id}`} scroll={false} aria-current={id === active ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <Link href="/experiments/seasonal-offer-2027/preview#launch">Офер 2027<ArrowUpRight size={16} /></Link>
        </Container>
      </header>
      <LaunchSteps layout={active} standalone />
    </main>
  );
}
