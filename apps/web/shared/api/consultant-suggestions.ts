import { fetchAPI } from "../lib/strapi";
import { consultantPageKey, localConsultantQuestions, readQuestions, type ConsultantQuestions } from "../data/consultant-questions";

export async function getConsultantSuggestions(pagePath: string): Promise<ConsultantQuestions> {
  const key = consultantPageKey(pagePath);
  const query = new URLSearchParams({ status: "published", "pagination[pageSize]": "2", "filters[pageKey][$in][0]": key });
  if (key !== "default") query.set("filters[pageKey][$in][1]", "default");
  ["pageKey", "question1", "question2", "question3"].forEach((field, index) => query.set(`fields[${index}]`, field));
  try {
    const response = await fetchAPI<{ data: { pageKey: string }[] }>(
      `/consultant-suggestion-sets?${query}`, { revalidate: 0, signal: AbortSignal.timeout(2500) },
    );
    return readQuestions(response.data.find((row) => row.pageKey === key)) ??
      readQuestions(response.data.find((row) => row.pageKey === "default")) ?? localConsultantQuestions("default");
  } catch {
    return localConsultantQuestions(key);
  }
}
