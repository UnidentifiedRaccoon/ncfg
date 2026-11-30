import { audience, averageIndex, webinars } from "./report-data";
import styles from "./report.module.css";

const ratingFormat = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 1 });
const peakAttendance = Math.max(...webinars.map(({ attended }) => attended));

export const reportSubtitle = "Итоги восьми вебинаров и двух анонимных опросов сотрудников";

export function ReportMetrics() {
  return (
    <dl className={styles.metrics}>
      <div>
        <dt>сотрудников посетили вебинары</dt>
        <dd className={styles.value}>{audience.attended} из {audience.invited}</dd>
        <dd>Хотя бы один эфир за год</dd>
      </div>
      <div>
        <dt>вопросов касались вычетов</dt>
        <dd className={styles.value}>{audience.deductionQuestions} из {audience.totalQuestions}</dd>
        <dd>Самая частая тема вопросов</dd>
      </div>
      <div>
        <dt>баллов из 100 по индексу</dt>
        <dd className={styles.value}>{averageIndex("start")} → {averageIndex("end")}</dd>
        <dd>В начале и в конце программы</dd>
      </div>
    </dl>
  );
}

export function WebinarResults({ heading: SectionTitle }: { heading: "h2" | "h3" | "h4" }) {
  return (
    <section aria-labelledby="webinars-title">
      <SectionTitle className={styles.sectionTitle} id="webinars-title">Как прошли вебинары</SectionTitle>
      <p>Посещаемость и средняя оценка каждого эфира</p>
      <table aria-labelledby="webinars-title">
        <thead><tr><th scope="col">Эфир</th><th scope="col">Из {audience.invited} приглашённых</th><th scope="col">Оценка¹</th></tr></thead>
        <tbody>
          {webinars.map(({ month, topic, attended, rating }) => (
            <tr key={month} className={attended === peakAttendance ? styles.peak : undefined}>
              <th scope="row"><span className={styles.topic}><small>{month}</small>{topic}</span></th>
              <td><span className={styles.attendance}><progress aria-hidden="true" max={audience.invited} value={attended} />{attended}</span></td>
              <td>{ratingFormat.format(rating)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>¹ По пятибалльной шкале среди оставивших оценку.</p>
    </section>
  );
}
