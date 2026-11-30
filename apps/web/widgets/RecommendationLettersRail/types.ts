import type { CertificateData } from "@/shared/api/certificates";

export interface RecommendationLettersRailProps {
  items: CertificateData[];
  className?: string;
  cardHeading?: "h3" | "h4";
}
