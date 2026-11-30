import { ArrowRight } from "lucide-react";

import { CmsAwareLink } from "@/shared/ui/CmsAwareLink";

import styles from "./team-insert.module.css";

export const teamTitle = "Программу ведёт команда НЦФГ";
export const projectName = "«Финансовая грамотность на рабочем месте»";
export const employers = "1 700+";

export function TeamLink() {
  return <CmsAwareLink className={styles.action} href="/about#team">О команде НЦФГ <ArrowRight size={16} aria-hidden="true" /></CmsAwareLink>;
}

export function TeamColumns({ heading: Heading }: { heading: "h1" | "h2" }) {
  return (
    <section className={`${styles.insert} ${styles.columns}`} aria-labelledby="team-heading">
      <div>
        <Heading id="team-heading">{teamTitle}</Heading>
        <p>Методологи готовят программу и материалы по личным и семейным финансам. Эксперты проводят вебинары и отвечают на вопросы сотрудников.</p>
        <TeamLink />
      </div>
      <div className={styles.proof}>
        <p className={styles.stat}><strong>{employers}</strong> работодателей</p>
        <p>В 2019–2021 годах они участвовали в программе НЦФГ {projectName}.</p>
        <CmsAwareLink href="/history" className={styles.source}>История проекта <ArrowRight size={16} aria-hidden="true" /></CmsAwareLink>
      </div>
    </section>
  );
}
