import type { ChatModelAdapter, ThreadMessage, ThreadMessageLike } from "@assistant-ui/react";
import { HISTORY_LIMIT, QUESTION_LIMIT, unavailable, type ConsultantScope, type Message, type Reply, type Source } from "./types";

import { turnsStorageKey } from "./consultantSession";
import { trackConsultant } from "./consultantAnalytics";

interface Turn {
  questionId: string;
  answerId: string;
  question: string;
  reply: Reply;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSource(value: unknown): value is Source {
  return record(value) && typeof value.title === "string" && !!value.title.trim() &&
    typeof value.url === "string" && /^https:\/\/ncfg\.ru\/(?:[a-zA-Z0-9-]+\/)*[a-zA-Z0-9-]*$/.test(value.url);
}

export function isReply(value: unknown): value is Reply {
  if (!record(value) || typeof value.text !== "string" || !value.text.trim() || value.text.length > 3000) return false;
  if (value.kind === "clarify") return true;
  if (value.kind === "answer") return Array.isArray(value.sources) && value.sources.length > 0 && value.sources.every(isSource);
  return (value.kind === "missing" || value.kind === "unavailable") &&
    (value.audience === "unknown" || value.audience === "company" || value.audience === "individual");
}

export function messageText(message: ThreadMessage) {
  return message.content.map((part) => part.type === "text" ? part.text : "").join("");
}

function completedTurns(messages: readonly ThreadMessage[]): Turn[] {
  const turns: Turn[] = [];
  for (let i = 1; i < messages.length; i++) {
    const previous = messages[i - 1];
    const message = messages[i];
    const reply = message.metadata.custom.reply;
    if (previous.role === "user" && message.role === "assistant" && message.status.type === "complete" && isReply(reply)) {
      turns.push({ questionId: previous.id, answerId: message.id, question: messageText(previous), reply });
    }
  }
  return turns;
}

export function restoreConversation(scope: ConsultantScope = "experiment"): ThreadMessageLike[] {
  try {
    const turns: unknown = JSON.parse(sessionStorage.getItem(turnsStorageKey(scope)) ?? "[]");
    if (!Array.isArray(turns)) return [];
    const ids = new Set<string>();
    const messages: ThreadMessageLike[] = [];
    for (const turn of turns) {
      if (!record(turn) || typeof turn.questionId !== "string" || typeof turn.answerId !== "string" ||
        !turn.questionId || !turn.answerId || turn.questionId === turn.answerId ||
        ids.has(turn.questionId) || ids.has(turn.answerId) || typeof turn.question !== "string" ||
        !turn.question.trim() || turn.question.length > QUESTION_LIMIT || !isReply(turn.reply)) continue;
      ids.add(turn.questionId);
      ids.add(turn.answerId);
      messages.push(
        { role: "user", id: turn.questionId, content: turn.question },
        { role: "assistant", id: turn.answerId, content: turn.reply.text, metadata: { custom: { reply: turn.reply } } },
      );
    }
    return messages;
  } catch {
    return [];
  }
}

export function saveConversation(messages: readonly ThreadMessage[], scope: ConsultantScope = "experiment") {
  const turns = completedTurns(messages);
  if (!turns.length) return;
  try {
    sessionStorage.setItem(turnsStorageKey(scope), JSON.stringify(turns));
  } catch {
    // The in-memory thread remains usable when browser storage is unavailable.
  }
}

export function consultantAdapter(pagePath: string, scope: ConsultantScope = "experiment", journalEnabled = false): ChatModelAdapter {
  return {
    async run({ messages, abortSignal }) {
      const sent = messages[messages.length - 1];
      const question = messageText(sent);
      const { conversationId, turnId, inputMode, position, surface } = sent.metadata.custom;
      const start = performance.now();
      const history: Message[] = completedTurns(messages)
        .filter(({ reply }) => reply.kind !== "unavailable")
        .slice(-HISTORY_LIMIT / 2)
        .flatMap(({ question, reply }) => [
          { role: "user", content: question },
          { role: "assistant", content: reply.text },
        ]);
      let reply: Reply = unavailable;
      try {
        const response = await fetch(scope === "public" ? "/api/website-consultant" : "/api/experiments/website-consultant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, history, pagePath, conversationId, turnId, inputMode, position, surface,
            journalNoticeVersion: journalEnabled ? 1 : undefined }),
          signal: abortSignal,
        });
        const result: unknown = await response.json();
        if (isReply(result) && (response.ok || result.kind === "unavailable")) reply = result;
      } catch {
        // A failed request offers the consultation forms. A stopped request is discarded below.
      }
      abortSignal.throwIfAborted();
      trackConsultant(scope, reply.kind, pagePath, performance.now() - start);
      return { content: [{ type: "text", text: reply.text }], metadata: { custom: { reply } } };
    },
  };
}
