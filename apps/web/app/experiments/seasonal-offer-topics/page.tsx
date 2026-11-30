import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Container } from "@/shared/ui/Container";

import { webinarCalendarLead, webinarTopics } from "../seasonal-offer-2027/preview/content";
import webinar from "../seasonal-offer-program-hero/images/webinar.webp";
import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import { Calendar } from "./Calendar";
import styles from "./topics.module.css";

export const metadata: Metadata = {
  title: "Восемь тем на год | Эксперименты НЦФГ",
  robots: { index: false, follow: false },
};

const layouts = [
  { id: "program", title: "Программа" },
  { id: "questions", title: "Вопросы" },
  { id: "calendar", title: "Календарь" },
] as const;

const questions = {
  "Февраль": "Как распределить зарплату на месяц?",
  "Март": "Как вернуть НДФЛ за последние три года?",
  "Апрель": "Как защитить деньги семьи от мошенников?",
  "Май": "Как понять, сколько на самом деле стоит кредит?",
  "Июнь": "С чего начать финансовую подушку?",
  "Сентябрь": "Какие финансовые риски стоит обсудить в семье?",
  "Октябрь": "Из чего сложится мой доход на пенсии?",
  "Ноябрь": "Что делать, если возник спор с банком?",
} satisfies Record<typeof webinarTopics[number]["month"], string>;

export default async function TopicsLab({ searchParams }: {
  searchParams: Promise<{ layout?: string | string[] }>;
}) {
  const { layout } = await searchParams;
  const active = layouts.find(({ id }) => id === layout)?.id ?? "program";

  return (
    <main className={`${onest.className} ${styles.lab}`} data-layout={active}>
      <header className={styles.toolbar}>
        <Container className={styles.bar}>
          <Link href="/experiments"><ArrowLeft size={16} />Эксперименты</Link>
          <nav aria-label="Варианты блока">
            {layouts.map(({ id, title }) => (
              <Link key={id} href={`?layout=${id}`} scroll={false} aria-current={active === id ? "page" : undefined}>
                {title}
              </Link>
            ))}
          </nav>
          <Link href="/experiments/seasonal-offer-2027/preview#topics">Офер 2027<ArrowUpRight size={16} /></Link>
        </Container>
      </header>
      <Container className={styles.surface}>
        <div className={styles.intro}>
          <h1>Восемь тем на год</h1>
          <p>{webinarCalendarLead}</p>
          {active === "program" && <Image className={styles.object} src={webinar} alt="" sizes="(max-width: 760px) 160px, 290px" />}
        </div>
        {active === "program" && (
          <ol className={styles.agenda} aria-label="Программа вебинаров">
            {webinarTopics.map((topic) => (
              <li key={topic.month}>
                <span>{topic.month}</span>
                <div><h2>{topic.title}</h2><p>{topic.description}</p></div>
              </li>
            ))}
          </ol>
        )}
        {active === "questions" && (
          <div className={styles.questions}>
            {webinarTopics.map((topic, index) => (
              <details key={topic.month} name="webinar-question" open={index === 0}>
                <summary>
                  <span>{topic.month}</span><h2>{questions[topic.month]}</h2><Plus size={21} aria-hidden="true" />
                </summary>
                <div className={styles.answer}>
                  <h3>{topic.title}</h3><p>{topic.description}</p>
                </div>
              </details>
            ))}
          </div>
        )}
        {active === "calendar" && <Calendar />}
      </Container>
    </main>
  );
}
