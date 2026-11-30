import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ConsultantChat } from "@/features/website-consultant";
import { getConsultantSuggestions } from "@/shared/api/consultant-suggestions";
import { buildPageMetadata } from "@/shared/lib/metadata";
import { CmsAwareLink } from "@/shared/ui/CmsAwareLink";
import { FinancialGamesLanding, FINANCIAL_GAMES_PATH } from "@/widgets/FinancialGames";

export const metadata = buildPageMetadata({
  path: "/experiments/website-consultant",
  title: "Консультант НЦФГ",
  description: "Ответы на вопросы о центре, его программах и проектах со ссылками на страницы сайта.",
  robots: { index: false, follow: false },
});

export const dynamic = "force-dynamic";

export default async function WebsiteConsultantPage() {
  const questions = await getConsultantSuggestions(FINANCIAL_GAMES_PATH);
  return (
    <>
      <main>
        <nav aria-label="Навигация по экспериментам" className="mx-auto flex max-w-7xl items-center px-5 sm:px-8">
          <Link href="/experiments" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--color-primary)] hover:underline">
            <ArrowLeft size={16} aria-hidden="true" />Эксперименты
          </Link>
        </nav>
        <FinancialGamesLanding />
        <section id="lead-form" aria-label="Корпоративная консультация" className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <CmsAwareLink prefetch={false} href="/consultation?audience=company" className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--color-primary)] underline underline-offset-4">
            Перейти к форме консультации <ArrowRight size={16} aria-hidden="true" />
          </CmsAwareLink>
        </section>
      </main>
      <ConsultantChat pagePath={FINANCIAL_GAMES_PATH} questions={questions} journalEnabled={process.env.CONSULTANT_JOURNAL_ENABLED === "1"} />
    </>
  );
}
