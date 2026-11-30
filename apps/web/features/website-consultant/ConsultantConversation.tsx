"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AssistantRuntimeProvider, useAui, useAuiState, useLocalRuntime, type ThreadMessage } from "@assistant-ui/react";
import { ArrowRight, ArrowUp, BookOpen, Square } from "lucide-react";
import { CmsAwareLink } from "@/shared/ui/CmsAwareLink";
import { createConsultantTurn } from "./consultantSession";
import { SuggestionButton, type SuggestionOrigin } from "./SuggestionButton";
import { trackConsultant, trackSuggestion } from "./consultantAnalytics";
import { consultantAdapter, isReply, messageText, restoreConversation, saveConversation } from "./conversationRuntime";
import { QUESTION_LIMIT, unavailable, getConsultationForms, type ConsultantQuestions, type ConsultantScope, type InputOrigin, type Reply } from "./types";
import styles from "./conversation.module.css";

interface ConversationProps {
  pagePath: string;
  scope: ConsultantScope;
  journalEnabled: boolean;
  questions: ConsultantQuestions;
  initialQuestion?: string;
  onStarted: () => void;
  open: boolean;
}

function Answer({ reply, onFormClick }: { reply: Reply; onFormClick: () => void }) {
  const forms = getConsultationForms(reply);
  return <>
    <p className={styles.text}>{reply.text}</p>
    {reply.kind === "answer" && <div className={styles.sources}>
      <p className={styles.caption}>Источники</p>
      {reply.sources.map(({ title, url }) => <CmsAwareLink key={url} prefetch={false} href={new URL(url).pathname} className={styles.source}>
        <BookOpen size={15} aria-hidden="true" /><span>{title}</span><ArrowRight size={15} aria-hidden="true" />
      </CmsAwareLink>)}
    </div>}
    {forms.length > 0 && <div className={styles.sources}>
      {forms.map(({ url, title }) => (
        <CmsAwareLink key={url} className={styles.cta} prefetch={false} href={url} onClick={onFormClick}>
          {title} <ArrowRight size={15} aria-hidden="true" />
        </CmsAwareLink>
      ))}
    </div>}
  </>;
}

function Bubble({ message, onFormClick }: { message: ThreadMessage; onFormClick: () => void }) {
  if (message.role === "user") return <p className={styles.question}><span className="sr-only">Вы. </span>{messageText(message)}</p>;
  if (message.role !== "assistant") return null;
  if (message.status.type === "running") return <p className={styles.status}>Ищу ответ в материалах сайта…</p>;
  if (message.status.type === "incomplete" && message.status.reason === "cancelled") return <p className={styles.status}>Ответ остановлен</p>;
  const reply = message.metadata.custom.reply;
  return <div className={styles.answer}><span className="sr-only">Консультант НЦФГ. </span><Answer reply={isReply(reply) ? reply : unavailable} onFormClick={onFormClick} /></div>;
}

function QuickQuestions({ questions, pagePath, scope, disabled, onSelect }: {
  pagePath: string;
  scope: ConsultantScope;
  questions: ConsultantQuestions;
  disabled: boolean;
  onSelect: (question: string, origin: InputOrigin) => void;
}) {
  return (
    <ul className={styles.suggestions} aria-label="Быстрые вопросы">
      {questions.map((question, index) => {
        const origin: SuggestionOrigin = { inputMode: "suggestion", surface: "panel", position: index === 0 ? 1 : index === 1 ? 2 : 3 };
        return (
          <li key={question}>
            <SuggestionButton pagePath={pagePath} scope={scope} origin={origin} className={styles.suggestion} disabled={disabled}
              onClick={() => onSelect(question, origin)}>
              {question}<ArrowRight size={16} aria-hidden="true" />
            </SuggestionButton>
          </li>
        );
      })}
    </ul>
  );
}

function Thread({ initialQuestion, onStarted, pagePath, scope, questions, open }: ConversationProps) {
  const aui = useAui();
  const messages = useAuiState((s) => s.thread.messages);
  const running = useAuiState((s) => s.thread.isRunning);
  const ready = useAuiState((s) => !s.thread.isDisabled && !s.thread.isLoading);
  const [draft, setDraft] = useState("");
  const quickMenu = useRef<HTMLDetailsElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const sentSuggestion = useRef(false);
  const bottomPinned = useRef(true);

  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && running) trackConsultant(scope, "closedPending", pagePath);
    wasOpen.current = open;
  }, [open, running, pagePath, scope]);

  const send = useCallback((value: string, origin: InputOrigin) => {
    const question = value.trim();
    if (!ready || !question || aui.thread().getState().isRunning) return false;
    if (quickMenu.current) quickMenu.current.open = false;
    bottomPinned.current = true;
    const isFirst = !aui.thread().getState().messages.some(message => message.role === "user");
    aui.thread().append({
      role: "user",
      content: [{ type: "text", text: question }],
      metadata: { custom: createConsultantTurn(scope, origin) },
    });
    trackConsultant(scope, "sent", pagePath);
    if (isFirst) trackConsultant(scope, "first", pagePath);
    if (origin.inputMode === "suggestion") trackSuggestion(scope, "chosen", pagePath, origin.position, origin.surface);
    onStarted();
    return true;
  }, [aui, onStarted, ready, scope, pagePath]);

  useEffect(() => {
    if (initialQuestion && !sentSuggestion.current && send(initialQuestion, { inputMode: "suggestion", position: 1, surface: "preview" })) sentSuggestion.current = true;
  }, [initialQuestion, send]);

  useEffect(() => { saveConversation(messages, scope); }, [messages, scope]);
  useEffect(() => {
    if (open && window.matchMedia("(min-width: 768px)").matches) field.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const el = list.current;
    if (!open || !el || !bottomPinned.current) return;
    // Keep the beginning of a long answer visible instead of jumping to its final line.
    const last = el.lastElementChild;
    el.scrollTop = last instanceof HTMLElement ? last.offsetTop : el.scrollHeight;
  }, [messages, open]);

  function submit() {
    if (send(draft, { inputMode: "typed" })) setDraft("");
  }

  return <div className={styles.conversation}>
    <div className={styles.messages} role="log" aria-label="Переписка с консультантом" aria-live="polite" ref={list}
      onScroll={(event) => {
        const el = event.currentTarget;
        bottomPinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
      }}>
      {messages.length === 0 && <div className={styles.welcome}>
        <p className={styles.welcomeTitle}>Что вы хотите узнать?</p>
        <p>Отвечу по материалам сайта НЦФГ и покажу, где об этом можно прочитать.</p>
        <QuickQuestions scope={scope} pagePath={pagePath} questions={questions} disabled={!ready} onSelect={send} />
      </div>}
      {messages.map((message) => <Bubble key={message.id} message={message} onFormClick={() => trackConsultant(scope, "form", pagePath)} />)}
    </div>
    {messages.length > 0 && !running && (
      <details ref={quickMenu} className={styles.quickMenu} key={pagePath}>
        <summary>Вопросы по странице</summary>
        <QuickQuestions scope={scope} pagePath={pagePath} questions={questions} disabled={!ready} onSelect={send} />
      </details>
    )}
    <form className={styles.form} onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <label className="sr-only" htmlFor="consultant-question">Ваш вопрос</label>
      <textarea className="ym-disable-keys" ref={field} id="consultant-question" rows={1} maxLength={QUESTION_LIMIT} value={draft}
        placeholder="Ваш вопрос…" onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia("(min-width: 768px)").matches) {
            event.preventDefault();
            submit();
          }
        }} />
      {running ? <button className={styles.stop} type="button" onClick={() => aui.thread().cancelRun()}>
        <Square size={12} fill="currentColor" aria-hidden="true" />Стоп
      </button> : <button type="submit" className={styles.send} disabled={!ready || !draft.trim()} aria-label="Отправить вопрос">
        <ArrowUp size={20} aria-hidden="true" />
      </button>}
    </form>
  </div>;
}

export function ConsultantConversation(props: ConversationProps) {
  const [initialMessages] = useState(() => restoreConversation(props.scope));
  const adapter = useMemo(() => consultantAdapter(props.pagePath, props.scope, props.journalEnabled), [props.pagePath, props.scope, props.journalEnabled]);
  const runtime = useLocalRuntime(adapter, { initialMessages });
  return <AssistantRuntimeProvider runtime={runtime}><Thread {...props} /></AssistantRuntimeProvider>;
}
