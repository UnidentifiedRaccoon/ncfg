import { ArrowRight, Paperclip } from "lucide-react";
import Link from "next/link";

import { Container } from "@/shared/ui/Container";

import { audience, averageIndex } from "../seasonal-offer-hr-report/report-data";
import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import styles from "./results.module.css";

export function ReportSheet({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  const Subheading = standalone ? "h2" : "h3";

  return (
    <section id="results" aria-labelledby="results-heading" className={`${styles.section} ${onest.className}`}>
      <Container className={styles.spread}>
        <Heading id="results-heading" className={styles.title}>По итогам программы у вас будет отчёт для руководства</Heading>
        <section id="report-fragment" className={styles.sheet} aria-labelledby="report-contents">
          <Subheading id="report-contents" className={styles.heading}>Что вы узнаете из отчёта</Subheading>
          <dl className={styles.contents}>
            <div>
              <dt>Как прошли вебинары</dt>
              <dd>Сколько сотрудников пришли на каждый эфир и какую оценку в среднем ему поставили.</dd>
              <dd className={styles.example}><strong>{audience.attended} из {audience.invited}</strong> приглашённых сотрудников посетили хотя бы один вебинар за год.</dd>
            </div>
            <div>
              <dt>К каким темам стоит вернуться</dt>
              <dd>Какие вопросы задавали сотрудники и что стоит включить в программу следующего года.</dd>
              <dd className={styles.example}><strong>{audience.deductionQuestions} из {audience.totalQuestions}</strong> вопросов сотрудников касались налоговых вычетов. Это самая частая тема.</dd>
            </div>
            <div>
              <dt>Как изменилось финансовое здоровье команды</dt>
              <dd>
                Сравним результаты двух анонимных опросов — в начале и конце программы. Вы увидите динамику индекса по восьми направлениям, от долговой нагрузки до финансового стресса.
              </dd>
              <dd className={styles.example}><strong>{averageIndex("start")} → {averageIndex("end")}</strong> средний индекс по шкале от 0 до 100 в начале и в конце программы.</dd>
            </div>
          </dl>
          <footer className={styles.footer}>
            <p><Paperclip size={18} aria-hidden="true" />У вас также останутся записи и презентации всех вебинаров.</p>
            <Link className={styles.link} href="/experiments/seasonal-offer-hr-report">
              Посмотреть пример полного отчёта <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </footer>
        </section>
      </Container>
    </section>
  );
}
