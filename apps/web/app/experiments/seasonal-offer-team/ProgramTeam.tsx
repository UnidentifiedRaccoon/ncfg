import type { ReactNode } from "react";

import { Container } from "@/shared/ui/Container";

import { onest } from "../seasonal-offer-program-hero/ProgramHero";
import { TeamColumns } from "./TeamColumns";
import insert from "./team-insert.module.css";
import styles from "./team.module.css";

export function ProgramTeam({ children }: { children: ReactNode }) {
  return (
    <div id="team" className={`${styles.section} ${onest.className}`}>
      <Container className={insert.stage}>
        <TeamColumns heading="h2" />
        {children}
      </Container>
    </div>
  );
}
