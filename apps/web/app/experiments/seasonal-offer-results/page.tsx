import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { buildPageMetadata } from "@/shared/lib/metadata";
import { Container } from "@/shared/ui/Container";

import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import toolbar from "../seasonal-offer-topics/topics.module.css";
import { ReportSheet } from "./ReportSheet";
import styles from "./results.module.css";

export const metadata = buildPageMetadata({
  path: "/experiments/seasonal-offer-results",
  title: "Результат в цифрах — лист отчёта",
  description: "Что получает HR по итогам программы финансового здоровья сотрудников.",
  robots: { index: false, follow: false },
});

export default function ResultsLab() {
  return (
    <main className={`${styles.lab} ${onest.className}`}>
      <header className={toolbar.toolbar}>
        <Container className={toolbar.bar}>
          <Link href="/experiments"><ArrowLeft size={16} aria-hidden="true" />Эксперименты</Link>
          <span className={styles.pageName}>Результат в цифрах</span>
        </Container>
      </header>
      <ReportSheet standalone />
    </main>
  );
}
