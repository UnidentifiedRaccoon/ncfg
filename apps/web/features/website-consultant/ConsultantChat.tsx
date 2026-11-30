"use client";

import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, ChevronUp, MessagesSquare, X } from "lucide-react";
import { trackConsultant } from "./consultantAnalytics";
import { turnsStorageKey } from "./consultantSession";
import { SuggestionButton } from "./SuggestionButton";
import { RecordingNotice } from "./RecordingNotice";
import type { ConsultantQuestions, ConsultantScope } from "./types";
import { useConsultantPanel } from "./useConsultantPanel";
import styles from "./consultant-panel.module.css";

const Conversation = lazy(() =>
  import("./ConsultantConversation").then(({ ConsultantConversation }) => ({ default: ConsultantConversation }))
);

const noSubscribe = () => () => {};
const clientReady = () => true;
const serverNotReady = () => false;
function hasSavedConversation(scope: ConsultantScope) {
  try {
    return Boolean(sessionStorage.getItem(turnsStorageKey(scope)));
  } catch {
    return false;
  }
}

export function ConsultantChat({ pagePath, questions, journalEnabled, scope = "experiment" }: {
  pagePath: string;
  questions: ConsultantQuestions;
  journalEnabled: boolean;
  scope?: ConsultantScope;
}) {
  const { dialogRef, launcherRef, mobile, open, showPanel, closePanel } = useConsultantPanel();
  const [activated, setActivated] = useState(false);
  const [started, setStarted] = useState(false);
  const [initialQuestion, setInitialQuestion] = useState<string>();
  const hydrated = useSyncExternalStore(noSubscribe, clientReady, serverNotReady);
  const saved = useSyncExternalStore(noSubscribe, () => hasSavedConversation(scope), serverNotReady);
  const swipeStart = useRef(0);
  const panelId = useId();
  const titleId = useId();
  const [suggestion] = questions;
  const preview = useRef<HTMLDivElement>(null);
  const shownOn = useRef<string | null>(null);
  const previouslyOpen = useRef(false);
  useEffect(() => {
    if (open && !previouslyOpen.current) trackConsultant(scope, "opened", pagePath);
    previouslyOpen.current = open;
  }, [open, pagePath, scope]);

  useEffect(() => {
    const element = preview.current;
    if (scope !== "public" || !hydrated || open || !element || shownOn.current === pagePath) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || document.visibilityState !== "visible") return;
      shownOn.current = pagePath;
      trackConsultant(scope, "shown", pagePath);
      observer.disconnect();
    });
    const watch = () => {
      observer.unobserve(element);
      observer.observe(element);
    };
    watch();
    document.addEventListener("visibilitychange", watch);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", watch);
    };
  }, [hydrated, open, pagePath, scope]);
  const hasConversation = started || saved;
  const onStarted = useCallback(() => setStarted(true), []);

  // Back/Forward can open a dialog before the visitor interacts with its launcher.
  if (open && !activated) setActivated(true);

  return (
    <div className={`${styles.widget} ym-hide-content`} data-consultant-widget="">
      <div ref={preview} className={styles.preview} hidden={!hydrated || open} data-consultant-preview="">
        <button ref={launcherRef} className={styles.launcher} type="button" onClick={showPanel}
          aria-haspopup="dialog" aria-controls={panelId} aria-expanded={open}>
          <MessagesSquare size={21} aria-hidden="true" />
          {hasConversation ? "Продолжить диалог" : "Спросить НЦФГ"}
          <ChevronUp className={styles.chevron} size={18} aria-hidden="true" />
        </button>
        {journalEnabled && !hasConversation && <div className={styles.previewNotice}><RecordingNotice /></div>}
        {!hasConversation && (
          <SuggestionButton scope={scope} pagePath={pagePath} origin={{ inputMode: "suggestion", position: 1, surface: "preview" }} className={styles.previewQuestion} aria-haspopup="dialog" aria-controls={panelId}
            onClick={() => { setInitialQuestion(suggestion); showPanel(); }}>
            {suggestion}<ArrowUpRight size={16} aria-hidden="true" />
          </SuggestionButton>
        )}
      </div>
      <dialog id={panelId} ref={dialogRef} className={styles.panel} aria-labelledby={titleId}
        aria-modal={open && mobile ? true : undefined}
        onCancel={(event) => { event.preventDefault(); closePanel(); }}
        onClick={(event) => {
          if (!mobile || event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientY < bounds.top || event.clientY > bounds.bottom ||
            event.clientX < bounds.left || event.clientX > bounds.right) closePanel();
        }}>
        <div aria-hidden="true" className={styles.grip}
          onPointerDown={(event) => {
            swipeStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={(event) => { if (event.clientY - swipeStart.current > 60) closePanel(); }} />
        <header className={styles.heading}>
          <span className={styles.mark} aria-hidden="true"><MessagesSquare size={23} /></span>
          <h2 id={titleId}>Консультант НЦФГ</h2>
          <button type="button" className={styles.close} onClick={closePanel} aria-label="Свернуть чат">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {journalEnabled && <RecordingNotice />}
        {activated && (
          <Suspense fallback={<p className={styles.loading} role="status">Открываем чат…</p>}>
            <Conversation pagePath={pagePath} scope={scope} questions={questions} journalEnabled={journalEnabled} open={open} initialQuestion={initialQuestion} onStarted={onStarted} />
          </Suspense>
        )}
      </dialog>
    </div>
  );
}
