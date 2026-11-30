import type { Metadata } from "next";

import { SeasonOfferComparison } from "./SeasonOfferComparison";

export const metadata: Metadata = {
  title: "Сравнение сезонных оферов | НЦФГ",
  robots: { index: false, follow: false },
};

export default function SeasonOfferComparisonPage() {
  return <SeasonOfferComparison />;
}
