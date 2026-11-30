import { handleConsultantRequest } from "@/features/website-consultant/server/handleConsultantRequest";

export function POST(request: Request) {
  return handleConsultantRequest(request, "experiment");
}
