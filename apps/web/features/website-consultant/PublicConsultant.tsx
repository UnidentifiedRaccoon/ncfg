"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { ConsultantQuestions } from "./types";

const Widget = lazy(() => import("./ConsultantChat").then(module => ({ default: module.ConsultantChat })));
interface PublicConfig { journalEnabled: boolean; questions: ConsultantQuestions }

function isQuestions(value: unknown): value is ConsultantQuestions {
  return Array.isArray(value) && value.length === 3 && value.every(q => typeof q === "string" && q.trim());
}

export function PublicConsultant() {
  const path = usePathname();
  return path ? <PublicPageConsultant key={path} path={path} /> : null;
}

function PublicPageConsultant({ path }: { path: string }) {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      const response = await fetch(`/api/website-consultant/suggestions?path=${encodeURIComponent(path)}`, {
        cache: "no-store", signal: controller.signal,
      });
      if (response.status !== 200) return;
      const result: unknown = await response.json();
      if (!controller.signal.aborted && result && typeof result === "object" &&
        "questions" in result && isQuestions(result.questions) &&
        "journalEnabled" in result && typeof result.journalEnabled === "boolean") {
        setConfig({ questions: result.questions, journalEnabled: result.journalEnabled });
      }
    }
    // The server controls widget availability and whether journaling is enabled.
    // If the configuration cannot be read, keep the launcher closed.
    void read().catch(() => {});
    return () => controller.abort();
  }, [path]);

  if (!config) return null;
  return <Suspense fallback={null}>
    <Widget pagePath={path} questions={config.questions} journalEnabled={config.journalEnabled} scope="public" />
  </Suspense>;
}
