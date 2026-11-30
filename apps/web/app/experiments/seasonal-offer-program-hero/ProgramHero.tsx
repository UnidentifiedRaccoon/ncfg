import { Onest } from "next/font/google";

import { Button } from "@/shared/ui/Button";
import { Container } from "@/shared/ui/Container";

import { ProgramRoute } from "./ProgramRoute";
import route from "./program-route.module.css";
import { ProgramMaterials } from "./ProgramMaterials";
import styles from "./program-hero.module.css";

export const onest = Onest({ subsets: ["cyrillic", "latin"], display: "swap" });
const nafiStudyUrl = "https://nafi.ru/polls/rossiyane-khuzhe-rabotayut-iz-za-problem-s-dengami-i-gotovy-uchitsya-fingramotnosti-na-rabote/";

type ProgramHeroProps = {
  layout: "route" | "below" | "side";
  actionHref: string;
  withSiteHeader?: boolean;
};

export function ProgramHero({ layout: activeLayout, actionHref, withSiteHeader }: ProgramHeroProps) {
  const heroStyles = activeLayout === "route" ? route : styles;

  return (
    <section
      aria-labelledby="program-hero-heading"
      className={`${onest.className} ${heroStyles.hero}`}
      data-site-header={withSiteHeader || undefined}
      data-layout={activeLayout}
    >
      <Container className={heroStyles.stage}>
        <div className={heroStyles.copy}>
          <h1 id="program-hero-heading" className={heroStyles.heading}>
            {activeLayout === "below" ? (
              <>
                Запустите программу заботы
                <br />
                о финансовом здоровье
              </>
            ) : activeLayout === "route" ? (
              <>Запустите программу <span>заботы о финансовом</span> здоровье</>
            ) : (
              <>Запустите программу <span>финансовой грамотности</span> для сотрудников</>
            )}
          </h1>
          {activeLayout !== "side" ? (
            <p className={heroStyles.lead}>
              Участники получат ответы экспертов на финансовые вопросы,
              а компания — инструмент для поддержки вовлечённости
            </p>
          ) : (
            <p className={heroStyles.lead}>
              Годовая программа НЦФГ на 2027 год. Сотрудники разбирают личные финансы
              на восьми вебинарах, а HR получает готовые письма и отчёт по двум анонимным замерам.
            </p>
          )}
          <Button
            href={actionHref}
            size={activeLayout === "route" ? "lg" : "md"}
            className={activeLayout === "route"
              ? route.cta
              : "mt-5 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 md:mt-6"}
          >
            Обсудить программу
          </Button>
          {activeLayout !== "side" && (
            <div className={styles.footnote}>
              <p id="financial-stress-note" role="doc-footnote">
                <a href={nafiStudyUrl}>
                  <strong>3,5 часа рабочего времени в неделю</strong>
                </a>
                {" "}тратится на переживания о личных финансах
              </p>
            </div>
          )}
        </div>

        {activeLayout === "route" ? <ProgramRoute /> : <ProgramMaterials layout={activeLayout} />}
      </Container>
    </section>
  );
}
