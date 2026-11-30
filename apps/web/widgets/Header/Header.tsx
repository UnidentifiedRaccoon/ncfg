import { fetchHeaderCompanyNavigation } from "@/shared/api/data-provider";
import { withCmsFallback } from "@/shared/lib/cms-fallback";

import { HeaderClient, type DockTone } from "./HeaderClient";
import {
  COMPANY_NAVIGATION,
  withFinancialGamesNavigation,
  type CompanyNavigationCategory,
} from "./companyNavigation";

async function loadCompanyNavigation(): Promise<
  readonly CompanyNavigationCategory[]
> {
  return withCmsFallback<readonly CompanyNavigationCategory[]>(
    async () => {
      const categories = await fetchHeaderCompanyNavigation();
      if (categories.length === 0) {
        throw new Error("CMS returned an empty company navigation");
      }

      return categories.map((category) => ({
        id: category.id,
        title: category.title,
        services: category.services.map((service) => ({
          title: service.title,
          href: `/companies/${service.slug}`,
        })),
      }));
    },
    {
      label: "header company navigation",
      fallback: COMPANY_NAVIGATION,
    }
  );
}

export async function Header({ tone }: { tone?: DockTone } = {}) {
  const companyNavigation = withFinancialGamesNavigation(await loadCompanyNavigation());

  return <HeaderClient companyNavigation={companyNavigation} tone={tone} />;
}
