import { fetchSiteSettings } from "@/shared/api/data-provider";
import { buildPageMetadata } from "@/shared/lib/metadata";
import { Footer } from "@/widgets/Footer";
import { LeadForm } from "@/widgets/LeadForm";

export const metadata = buildPageMetadata({
  path: "/consultation",
  title: "Запись на консультацию",
  description: "Оставьте контакты и вопрос специалисту НЦФГ, чтобы обсудить программы финансовой грамотности.",
});

export default async function ConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string | string[] }>;
}) {
  const [{ audience }, siteSetting] = await Promise.all([searchParams, fetchSiteSettings()]);
  const corporate = audience === "company";
  const pageTitle = corporate ? "Консультация для компании" : "Запись на консультацию";

  return (
    <>
      <main className="ym-hide-content">
        <LeadForm
          compact
          audience={corporate ? "corporate" : "general"}
          pageTitle={pageTitle}
          contactEmail={siteSetting.contactsEmail}
          description={corporate
            ? "Оставьте контакты, и специалист НЦФГ свяжется с вами, чтобы обсудить задачу вашей компании."
            : "Оставьте контакты, и специалист НЦФГ свяжется с вами по поводу консультации."}
        />
      </main>
      <Footer settings={siteSetting} isConsultationPage />
    </>
  );
}
