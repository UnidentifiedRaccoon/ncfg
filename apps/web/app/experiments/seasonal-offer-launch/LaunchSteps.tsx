import Image from "next/image";

import { Container } from "@/shared/ui/Container";

import { launchSteps } from "../seasonal-offer-2027/preview/content";
import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import webinar from "../seasonal-offer-program-hero/images/webinar.webp";
import styles from "./launch.module.css";

const hrLabel = "HR";
const ncfgLabel = "НЦФГ";

type LaunchStepsProps = {
  layout?: "spread" | "route";
  standalone?: boolean;
};

export function LaunchSteps({ layout = "spread", standalone = false }: LaunchStepsProps) {
  const Heading = standalone ? "h1" : "h2";
  const StepHeading = standalone ? "h2" : "h3";

  return (
    <section id="launch" aria-labelledby="launch-heading" data-layout={layout} className={`${styles.section} ${onest.className}`}>
      <Container className={styles.composition}>
        <header className={styles.intro}>
          <Heading id="launch-heading" className={styles.title}>Три шага до первого вебинара</Heading>
          <p>Вы выбираете даты, создаёте встречи и приглашаете сотрудников. Мы готовим содержание, письма и материалы для каждого эфира.</p>
          {layout === "route" && <Image className={styles.illustration} src={webinar} alt="" sizes="300px" />}
        </header>
        <div className={styles.body}>
          <ol className={styles.steps}>
            {launchSteps.map(({ title, hr, ncfg }, index) => (
              <li key={title} className={styles.step}>
                <StepHeading className={styles.stepTitle}>
                  <span className={styles.number} aria-hidden="true">{index + 1}</span>
                  <span>{title}</span>
                </StepHeading>
                <dl className={styles.roles}>
                  <div><dt>{hrLabel}</dt><dd>{hr}</dd></div>
                  <div><dt>{ncfgLabel}</dt><dd>{ncfg}</dd></div>
                </dl>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
