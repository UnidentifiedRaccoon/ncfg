import type { Metadata } from "next";

import { fetchSiteSettings } from "@/shared/api/data-provider";
import { Container } from "@/shared/ui/Container";
import { FAQ } from "@/widgets/FAQ";
import { Footer } from "@/widgets/Footer";
import { Header } from "@/widgets/Header";
import { LeadForm } from "@/widgets/LeadForm";

import { LaunchSteps } from "../../seasonal-offer-launch/LaunchSteps";
import { onest, ProgramHero } from "../../seasonal-offer-program-hero/ProgramHero";
import { ReportSheet } from "../../seasonal-offer-results/ReportSheet";
import { ProgramTeam } from "../../seasonal-offer-team/ProgramTeam";
import { Calendar } from "../../seasonal-offer-topics/Calendar";
import calendar from "../../seasonal-offer-topics/wall-calendar.module.css";
import { faqItems } from "./content";
import { SeasonOfferEventGallery } from "./SeasonOfferEventGallery";
import "./preview.css";

const program = {
  id: "seasonal-offer-2027",
  title: "Финансовая грамотность на рабочем месте — программа 2027",
};

export const metadata: Metadata = {
  title: `${program.title} | НЦФГ`,
  description: "Восемь вебинаров для сотрудников, два замера финансового благополучия и отчёт для руководства.",
  robots: { index: false, follow: false },
};

function WebinarCalendar() {
  return (
    <section id="topics" aria-labelledby="topics-heading" className={`${onest.className} ${calendar.section}`}>
      <Container>
        <div className={calendar.board}>
          <header className={calendar.cover}>
            <div>
              <h2 id="topics-heading">Восемь тем на год</h2>
              <p>На каждом часовом вебинаре сотрудники разбирают с экспертом одну тему и задают свои вопросы.</p>
            </div>
            <span className={calendar.year}>2027</span>
          </header>
          <Calendar variant="wall" />
        </div>
      </Container>
    </section>
  );
}

export default async function SeasonOffer2027Preview() {
  const settings = await fetchSiteSettings();

  return (
    <>
      <Header />
      <main className={`${onest.className} seasonal-offer-preview`}>
        <ProgramHero layout="route" actionHref="#lead-form" withSiteHeader />
        <div data-header-hero-end aria-hidden="true" />
        <WebinarCalendar />
        <ReportSheet />
        <LaunchSteps />
        <ProgramTeam>
          <SeasonOfferEventGallery />
        </ProgramTeam>
        <LeadForm
          audience="corporate"
          program={program}
          compact
          description="Стоимость годовой программы фиксирована и не зависит от числа участников. Оставьте имя и email — обсудим задачи вашей команды и согласуем даты вебинаров."
        />
        <FAQ title="Что обычно спрашивают HR" items={faqItems} />
      </main>
      <Footer settings={settings} />
    </>
  );
}
