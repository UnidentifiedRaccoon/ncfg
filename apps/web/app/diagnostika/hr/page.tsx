import { cache } from "react";
import type { Metadata } from "next";
import { HrDiagnosticSurvey } from "@/features/hr-diagnostic";
import { Footer, Header } from "@/widgets";
import { fetchSiteSettings } from "@/shared/api/data-provider";
import {
  getHrDiagnosticTest,
  HR_DIAGNOSTIC_SLUG,
} from "@/entities/HrDiagnostic";
import { buildPageMetadata } from "@/shared/lib/metadata";
import type { HrDiagnosticTest } from "@/entities/HrDiagnostic";

export const revalidate = 0;

const getHrDiagnosticTestForPage = cache(async (): Promise<HrDiagnosticTest> => {
  const test = await getHrDiagnosticTest(HR_DIAGNOSTIC_SLUG);
  if (!test) {
    throw new Error(`HR diagnostic test "${HR_DIAGNOSTIC_SLUG}" is not configured in Strapi`);
  }

  return test;
});

export async function generateMetadata(): Promise<Metadata> {
  const test = await getHrDiagnosticTestForPage();

  return buildPageMetadata({
    path: `/diagnostika/${HR_DIAGNOSTIC_SLUG}`,
    title: test.title,
    description:
      test.introLead ??
      "Анкета-скрининг НЦФГ для HR-специалистов о финансовом благополучии сотрудников.",
    robots: {
      index: false,
      follow: false,
    },
  });
}

export default async function HrDiagnosticPage() {
  const [siteSetting, test] = await Promise.all([
    fetchSiteSettings(),
    getHrDiagnosticTestForPage(),
  ]);

  return (
    <>
      <Header />
      <main aria-label={test.title}>
        <HrDiagnosticSurvey test={test} />
      </main>
      <Footer settings={siteSetting} />
    </>
  );
}
