import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { buildPageMetadata } from "@/shared/lib/metadata";
import { Container } from "@/shared/ui/Container";

import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import toolbar from "../seasonal-offer-topics/topics.module.css";
import { SeasonOfferEventGallery } from "../seasonal-offer-2027/preview/SeasonOfferEventGallery";
import { TeamInsert, teamLayouts } from "./TeamInsert";
import insert from "./team-insert.module.css";
import styles from "./team.module.css";

export const metadata = buildPageMetadata({
  path: "/experiments/seasonal-offer-team",
  title: "Программу ведёт команда НЦФГ",
  description: "Опыт НЦФГ в обучении сотрудников в рамках федерального проекта 2019–2021 годов.",
  robots: { index: false, follow: false },
});

export default async function TeamLab({ searchParams }: {
  searchParams: Promise<{ layout?: string | string[] }>;
}) {
  const { layout } = await searchParams;
  const active = teamLayouts.find(({ id }) => id === layout)?.id ?? "columns";

  return (
    <main className={`${styles.lab} ${onest.className}`}>
      <header className={toolbar.toolbar}>
        <Container className={toolbar.bar}>
          <Link href="/experiments"><ArrowLeft size={16} aria-hidden="true" />Эксперименты</Link>
          <nav aria-label="Варианты блока о команде">
            {teamLayouts.map(({ id, label }) => (
              <Link key={id} href={`?layout=${id}`} aria-current={active === id ? "page" : undefined} scroll={false}>{label}</Link>
            ))}
          </nav>
          <Link href="/experiments/seasonal-offer-2027/preview#team">Офер 2027<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </Container>
      </header>
      <Container className={insert.stage}>
        <TeamInsert layout={active} />
        <SeasonOfferEventGallery />
      </Container>
    </main>
  );
}
