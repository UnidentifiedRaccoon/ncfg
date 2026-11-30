import { ReportBrand } from "./ReportBrand";
import { audience, dimensions, recommendations, reportTitle } from "./report-data";
import { ReportMetrics, WebinarResults, reportSubtitle } from "./ReportOverview";
import styles from "./report.module.css";

export function AnnualReport({ headingLevel = 1 }: { headingLevel?: 1 | 2 | 3 }) {
  const [Title, SectionTitle, FindingTitle] = ({
    1: ["h1", "h2", "h3"],
    2: ["h2", "h3", "h4"],
    3: ["h3", "h4", "h5"],
  } as const)[headingLevel];

  return (
    <article className={styles.paper} aria-labelledby="report-title">
      <header className={styles.masthead}>
        <ReportBrand />
        <span>Программа «Финансовая грамотность на рабочем месте»</span>
        <span>Февраль — ноябрь 2027</span>
      </header>

      <div className={styles.intro}>
        <p className={styles.kicker}>Годовой отчёт для руководства · Демонстрационные данные</p>
        <Title className={styles.title} id="report-title">{reportTitle}</Title>
        <p className={styles.subtitle}>{reportSubtitle}</p>
      </div>

      <ReportMetrics />

      <div className={styles.columns}>
        <WebinarResults heading={SectionTitle} />

        <section aria-labelledby="survey-title">
          <SectionTitle className={styles.sectionTitle} id="survey-title">Что показали опросы</SectionTitle>
          <p>Индекс по направлениям, баллы из 100</p>
          <table aria-labelledby="survey-title">
            <thead><tr><th scope="col">Направление</th><th scope="col">Начало</th><th scope="col">Конец</th></tr></thead>
            <tbody>
              {dimensions.map(({ name, start, end }) => (
                <tr key={name}><th scope="row">{name}</th><td>{start}</td><td className={styles.endScore}>{end}</td></tr>
              ))}
            </tbody>
          </table>
          <p className={styles.note}>Ответили {audience.openingResponses} человек в начале и {audience.closingResponses} в конце.<br />Чем выше балл, тем благополучнее ситуация.</p>
        </section>
      </div>

      <section className={styles.recommendations} aria-labelledby="next-topics">
        <SectionTitle className={styles.sectionTitle} id="next-topics">К каким темам вернуться</SectionTitle>
        <div>
          {recommendations.map(({ title, finding, action }) => (
            <section key={title}><FindingTitle className={styles.findingTitle}>{title}</FindingTitle><p>{finding}<br />{action}</p></section>
          ))}
        </div>
      </section>
      <p className={styles.method}>Индекс — среднее восьми направлений. Сравниваются ответы групп, состав участников мог меняться.</p>
      <footer className={styles.footer}><span>Демонстрационные данные</span><strong>НЦФГ &nbsp;/&nbsp; 01</strong></footer>
    </article>
  );
}
