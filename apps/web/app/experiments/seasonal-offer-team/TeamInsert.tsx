import { TeamColumns, TeamLink, employers, projectName, teamTitle } from "./TeamColumns";
import styles from "./team-insert.module.css";

export const teamLayouts = [
  { id: "compact", label: "Вставка" },
  { id: "columns", label: "Две колонки" },
  { id: "project", label: "От проекта" },
] as const;

type Layout = (typeof teamLayouts)[number]["id"];

export function TeamInsert({ layout }: { layout: Layout }) {
  if (layout === "project") {
    return (
      <section className={`${styles.insert} ${styles.project}`} aria-labelledby="team-heading">
        <div className={styles.case}>
          <h1 id="team-heading">{projectName}</h1>
          <p>В 2019–2021 годах НЦФГ проводил программу для сотрудников в рамках проекта Минфина России при поддержке РСПП.</p>
          <p className={styles.caseMetric}><strong>{employers}</strong> работодателей участвовали в программе</p>
        </div>
        <div className={styles.signature}>
          <div>
            <h2>{teamTitle}</h2>
            <p>Методологи готовят материалы, а эксперты разбирают с сотрудниками их финансовые вопросы на вебинарах.</p>
          </div>
          <TeamLink />
        </div>
      </section>
    );
  }

  if (layout === "columns") return <TeamColumns heading="h1" />;


  return (
    <section className={`${styles.insert} ${styles.compact}`} aria-labelledby="team-heading">
      <div>
        <h1 id="team-heading">{teamTitle}</h1>
        <p>Методологи готовят материалы, эксперты проводят вебинары и отвечают на вопросы сотрудников. В 2019–2021 годах в программе НЦФГ {projectName} участвовали <strong>{employers} работодателей</strong>.</p>
      </div>
      <TeamLink />
    </section>
  );
}
