import { buildPageMetadata } from "@/shared/lib/metadata";

import { AnnualReport } from "./AnnualReport";
import styles from "./report.module.css";

export const metadata = buildPageMetadata({
  path: "/experiments/seasonal-offer-hr-report",
  title: "Финансовое здоровье команды — годовой отчёт",
  description: "Годовой отчёт для HR с демонстрационными данными о вебинарах и финансовом здоровье команды.",
  robots: { index: false, follow: false },
});

export default function AnnualReportPage() {
  return (
    <main className={styles.canvas}>
      <AnnualReport />
    </main>
  );
}
