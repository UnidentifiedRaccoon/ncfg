import { getConsultantSuggestions } from "@/shared/api/consultant-suggestions";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  if (process.env.CONSULTANT_PUBLIC_ENABLED !== "1") return new Response(null, { status: 204, headers });
  const path = new URL(request.url).searchParams.get("path");
  if (!path || path.length > 1024 || !/^\/(?!\/)[^?#\\\s]*$/u.test(path)) {
    return Response.json({ error: "Некорректный путь страницы." }, { status: 400, headers });
  }
  return Response.json({
    questions: await getConsultantSuggestions(path),
    journalEnabled: process.env.CONSULTANT_JOURNAL_ENABLED === "1",
  }, { headers });
}
