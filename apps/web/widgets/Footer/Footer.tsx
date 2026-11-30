import Image from "next/image";
import { CalendarDays, Mail, Phone, FileText, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { CmsAwareLink } from "@/shared/ui/CmsAwareLink";
import { Container } from "@/shared/ui/Container";
import type { StrapiSiteSetting } from "@/shared/api/types/strapi";
import { cn } from "@/shared/lib/cn";

interface FooterProps {
  settings: StrapiSiteSetting;
  isConsultationPage?: boolean;
}

const navigation = [
  { label: "Частным лицам", href: "/individuals" },
  { label: "Компаниям", href: "/companies" },
  { label: "Программы осени 2026", href: "/companies/season-offer" },
  { label: "Диагностика", href: "/diagnostika/financial-wellbeing" },
  { label: "Портфолио", href: "/portfolio" },
  { label: "О центре", href: "/about" },
  { label: "Вакансии", href: "/vacancies" },
  { label: "История", href: "/history" },
  { label: "Блог", href: "/blog" },
  { label: "Опыт клиентов", href: "/rekomendacii" },
] as const;

function normalizeCopyrightLine(value: string): string {
  return value
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\.$/, "")
    .trim()
    .toLowerCase();
}

function normalizeLegalLinkHref({
  label,
  href,
}: {
  label: string;
  href: string;
}): string {
  const normalizedLabel = label.trim().toLowerCase();

  if (normalizedLabel.includes("политика конфиденциальности")) {
    return "/politika-konfidencialnosti";
  }

  if (normalizedLabel.includes("пользовательское соглашение")) {
    return "/polzovatelskoe-soglashenie";
  }

  return href;
}

function FooterBackdrop() {
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 bg-[#050B16]" />

      <div
        aria-hidden="true"
        className="absolute -top-48 -left-48 h-[520px] w-[520px] rounded-full bg-[#3B82F6]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-56 left-1/4 h-[640px] w-[640px] rounded-full bg-[#58A8E0]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -top-56 -right-40 h-[620px] w-[620px] rounded-full bg-[#1E3A5F]/55 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(to_right,rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.12)_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/10 to-black/55"
      />
    </>
  );
}

function FooterLink({
  href,
  className,
  external = false,
  children,
}: {
  href: string;
  className?: string;
  external?: boolean;
  children: ReactNode;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <CmsAwareLink href={href} className={className}>
      {children}
    </CmsAwareLink>
  );
}

export function Footer({ settings, isConsultationPage = false }: FooterProps) {
  const hasLegalDocuments = settings.legalDocuments.length > 0;
  const legalLinks = settings.legalLinks.map((item) => ({
    ...item,
    href: normalizeLegalLinkHref(item),
  }));

  const panelClassName =
    "rounded-2xl border border-white/12 bg-[#0B1324] shadow-[0_28px_90px_rgba(0,0,0,0.55)] overflow-hidden";

  const dividerClassName = "border-white/10";

  const sectionTitleClassName = "text-sm font-semibold text-white";

  const linkClassName =
    "text-sm text-white/65 hover:text-white transition-colors hover:underline underline-offset-4 decoration-white/25";

  const mutedTextClassName = "text-sm text-white/65";

  const iconAccentClassName = "text-[#58A8E0]";

  const badgeClassName =
    "rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/60";

  const phoneSanitized = settings.contactsPhone.replace(/\s/g, "");
  const phoneWorkingHours = "(9–18 мск)";
  const officeAddress =
    "125414, Город Москва, ул. Петрозаводская, дом 18, корпус 1, квартира 110";
  const officeAddressHref =
    "https://yandex.ru/maps/213/moscow/house/petrozavodskaya_ulitsa_18k1/Z04Ycg5oQEAHQFtvfXR3dHhhYA==/";

  const copyrightTitle = settings.copyrightYears
    ? `© ${settings.copyrightYears} ${settings.organizationShortName}.`
    : `© ${settings.organizationShortName}.`;

  const copyrightText = settings.copyrightText ?? "";
  const showCopyrightText =
    Boolean(copyrightText.trim()) &&
    normalizeCopyrightLine(copyrightText) !==
      normalizeCopyrightLine(copyrightTitle);

  return (
    <footer id="contacts" className="relative overflow-hidden bg-[#050B16] text-white">
      <FooterBackdrop />

      <Container className="relative z-10">
        <div className="py-12 md:py-16">
          <div className={cn("relative", panelClassName)}>
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-x-0 top-0 h-12",
                "bg-gradient-to-b from-white/[0.06] to-transparent"
              )}
            />

            <div
              className={cn(
                "grid gap-0 md:grid-cols-2",
                hasLegalDocuments ? "lg:grid-cols-4" : "lg:grid-cols-3",
                "md:[&>*:nth-child(even)]:border-l lg:[&>*:nth-child(n+2)]:border-l"
              )}
            >
              <div
                className={cn(
                  "px-6 py-6 md:px-8 md:py-7 border-t first:border-t-0 md:border-t-0",
                  dividerClassName
                )}
              >
                <CmsAwareLink
                  href="/"
                  className="flex shrink-0 items-center gap-1"
                  aria-label="НЦФГ — на главную"
                >
                  <Image
                    src="/logo.svg"
                    alt="НЦФГ"
                    width={40}
                    height={40}
                    className="h-9 w-9 md:h-10 md:w-10 brightness-0 invert"
                  />
                  <span
                    className="text-base font-semibold leading-none tracking-[0.11em] text-white sm:text-xl lg:text-xl lg:tracking-[0.14em]"
                  >
                    {settings.organizationShortName}
                  </span>
                </CmsAwareLink>

                <p className={cn("mt-4 leading-relaxed", mutedTextClassName)}>
                  {settings.organizationFullName}
                </p>

                <div className={cn("mt-5 space-y-2", mutedTextClassName)}>
                  <a
                    href={`tel:${phoneSanitized}`}
                    data-ym-goal="phone_click"
                    className={cn(
                      "flex items-start gap-2 transition-colors",
                      "text-white/70 hover:text-white"
                    )}
                  >
                    <Phone aria-hidden="true" size={14} className={cn(iconAccentClassName, "mt-[3px] shrink-0")} />
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="whitespace-nowrap">{settings.contactsPhone}</span>
                      <span className="whitespace-nowrap text-xs text-white/60">{phoneWorkingHours}</span>
                    </span>
                  </a>
                  <a
                    href={`mailto:${settings.contactsEmail}`}
                    data-ym-goal="email_click"
                    className={cn(
                      "flex items-center gap-2 transition-colors",
                      "text-white/70 hover:text-white"
                    )}
                  >
                    <Mail size={14} className={iconAccentClassName} />
                    {settings.contactsEmail}
                  </a>
                  <CmsAwareLink
                    href={isConsultationPage ? "#lead-form" : "/consultation"}
                    data-ym-goal="cta_click"
                    data-ym-cta-location="footer"
                    className="flex min-h-11 w-fit max-w-full items-center gap-2 rounded-sm py-1 font-medium text-sky-200 underline decoration-sky-200/60 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-200"
                  >
                    <CalendarDays aria-hidden="true" size={14} className={cn(iconAccentClassName, "shrink-0")} />
                    <span className="text-pretty">Записаться на бесплатную консультацию</span>
                  </CmsAwareLink>
                  <a
                    href={officeAddressHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-ym-goal="map_click"
                    className={cn(
                      "flex items-start gap-2 transition-colors",
                      "text-white/70 hover:text-white"
                    )}
                  >
                    <MapPin size={14} className={cn(iconAccentClassName, "mt-0.5 shrink-0")} />
                    <span>{officeAddress}</span>
                  </a>
                </div>
              </div>

              <div
                className={cn(
                  "px-6 py-6 md:px-8 md:py-7 border-t first:border-t-0 md:border-t-0",
                  dividerClassName
                )}
              >
                <h3 className={sectionTitleClassName}>Навигация</h3>
                <ul className="mt-4 space-y-3">
                  {navigation.map((item) => (
                    <li key={item.href}>
                      <CmsAwareLink href={item.href} className={linkClassName}>
                        {item.label}
                      </CmsAwareLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className={cn(
                  "px-6 py-6 md:px-8 md:py-7 border-t first:border-t-0 md:border-t-0",
                  dividerClassName
                )}
              >
                <h3 className={sectionTitleClassName}>Социальные сети</h3>
                <ul className="mt-4 space-y-3">
                  {settings.socialLinks.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className={linkClassName} target="_blank" rel="noopener noreferrer" data-ym-goal="social_click">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>

                {legalLinks.length > 0 && (
                  <div className="mt-7">
                    <h4 className={cn(sectionTitleClassName, "text-sm")}>
                      Юридическая информация
                    </h4>
                    <ul className="mt-3 space-y-2">
                      {legalLinks.map((item) => {
                        const isInternal = item.href.startsWith("/");

                        return (
                          <li key={item.href}>
                            <FooterLink
                              href={item.href}
                              external={!isInternal}
                              className={linkClassName}
                            >
                              {item.label}
                            </FooterLink>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              {hasLegalDocuments && (
                <div
                  className={cn(
                    "px-6 py-6 md:px-8 md:py-7 border-t first:border-t-0 md:border-t-0",
                    dividerClassName
                  )}
                >
                  <h3 className={sectionTitleClassName}>{settings.legalDocumentsTitle ?? "Юридические документы"}</h3>
                  <ul className="mt-4 space-y-3">
                    {settings.legalDocuments.map((doc) => {
                      const badge =
                        doc.type === "pdf" || doc.type === "docx"
                          ? doc.type.toUpperCase()
                          : null;

                      return (
                        <li key={doc.href} className="flex items-start gap-3">
                          <FileText
                            size={16}
                            className={cn(iconAccentClassName, "shrink-0 mt-0.5")}
                          />
                          <a
                            href={doc.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-ym-goal="document_download"
                            className={cn(linkClassName, "flex-1")}
                          >
                            {doc.label}
                          </a>
                          {badge && <span className={badgeClassName}>{badge}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className={cn("px-6 py-5 md:px-8 md:py-6 border-t", dividerClassName)}>
              <div
                className="flex flex-col gap-1 text-sm text-white/50"
              >
                <p>{copyrightTitle}</p>
                {showCopyrightText && <p>{copyrightText}</p>}
                {settings.copyrightNotice && <p>{settings.copyrightNotice}</p>}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </footer>
  );
}
