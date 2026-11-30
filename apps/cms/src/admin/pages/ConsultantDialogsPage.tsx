import * as React from "react";
import { Box, Button, Flex, Table, Tbody, Td, Th, Thead, Tr, Typography, SingleSelect, SingleSelectOption, TextInput } from "@strapi/design-system";
import { Layouts, Page, useFetchClient } from "@strapi/strapi/admin";
import { useSearchParams } from "react-router-dom";

const access = [{ action: "api::consultant.dialogs.read", subject: null }];
const outcomes = { answer: "Ответ с источниками", clarify: "Уточнение", missing: "Сведений нет", unavailable: "Сервис недоступен", cancelled: "Отменено" };
const modes = { typed: "Свой вопрос", suggestion: "Быстрый вопрос", unknown: "Способ ввода неизвестен" };
interface Summary { conversationId: string; startedAt: string; pagePath: string; question: string; turns: number; outcome: keyof typeof outcomes }
interface LinkItem { title: string; url: string }
interface Turn extends Omit<Summary, "turns"> {
  turnId: string; durationMs: number; inputMode: keyof typeof modes; position?: number; surface?: "preview" | "panel";
  reply: { text: string; sources?: LinkItem[] } | null; formLinks: LinkItem[];
}
interface Results<T> { data: T[]; pagination: { total: number; pageSize: number; page: number } }
const time = (s: string) => new Date(s).toLocaleString("ru");

function TurnCard({ turn }: { turn: Turn }) {
  const origin = turn.inputMode === "suggestion" ? `Подсказка №${turn.position} · ${turn.surface === "preview" ? "превью" : "панель"}` : modes[turn.inputMode];
  return <article><Box background="neutral0" padding={5} hasRadius>
    <Flex direction="column" alignItems="stretch" gap={3}>
      <Typography variant="pi" textColor="neutral600">{time(turn.startedAt)} · {turn.pagePath} · {origin}</Typography>
      <h2><Typography variant="delta">{turn.question}</Typography></h2>
      <Typography variant="sigma">{outcomes[turn.outcome]} · {(turn.durationMs / 1000).toLocaleString("ru")} с</Typography>
      <Typography>{turn.reply?.text ?? "Посетитель остановил запрос до получения ответа."}</Typography>
      {turn.reply?.sources?.map(s => <Typography key={s.url}>Источник · <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></Typography>)}
      {turn.formLinks.map(s => <Typography key={s.url}>Предложена форма · <a href={`https://ncfg.ru${s.url}`} target="_blank" rel="noreferrer">{s.title}</a></Typography>)}
    </Flex>
  </Box></article>;
}

function Journal() {
  const [params, setParams] = useSearchParams();
  const dialog = params.get("dialog");
  const pageKey = dialog ? "turnPage" : "page";
  const currentPath = params.get("pagePath") || "";
  const [path, setPath] = React.useState(currentPath);
  React.useEffect(() => setPath(currentPath), [currentPath]);
  const query = new URLSearchParams({ page: params.get(pageKey) || "1" });
  if (!dialog) for (const k of ["pagePath", "inputMode", "outcome"]) { const v = params.get(k); if (v) query.set(k, v); }
  const endpoint = "/consultant-tools/dialogs" + (dialog ? "/" + encodeURIComponent(dialog) : "") + "?" + query;
  const { get } = useFetchClient();
  const [result, setResult] = React.useState<{ endpoint: string; list?: Results<Summary>; detail?: Results<Turn>; error?: boolean }>();
  React.useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        if (dialog) {
          const r = await get<Results<Turn>>(endpoint, { signal: controller.signal });
          if (!controller.signal.aborted) setResult({ endpoint, detail: r.data });
        } else {
          const r = await get<Results<Summary>>(endpoint, { signal: controller.signal });
          if (!controller.signal.aborted) setResult({ endpoint, list: r.data });
        }
      } catch { if (!controller.signal.aborted) setResult({ endpoint, error: true }); }
    })();
    return () => controller.abort();
  }, [get, dialog, endpoint]);
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k,v] of Object.entries(changes)) v ? next.set(k,v) : next.delete(k);
    setParams(next);
  };
  const current = result?.endpoint === endpoint ? result : undefined;
  const paging = current?.list?.pagination ?? current?.detail?.pagination;
  const pages = paging ? Math.ceil(paging.total / paging.pageSize) : 0;
  return <Layouts.Root><Layouts.Header title={dialog ? "Переписка" : "Диалоги"} /><Layouts.Content>
    <Flex direction="column" alignItems="stretch" gap={5}>
      {dialog ? <Box><Button variant="tertiary" onClick={() => update({ dialog: null, turnPage: null })}>К списку диалогов</Button></Box> :
        <form onSubmit={e => { e.preventDefault(); update({ pagePath: path.trim(), page: null }); }}><Box background="neutral0" padding={4} hasRadius>
          <Flex wrap="wrap" gap={4} alignItems="flex-end">
            <label>Страница<TextInput placeholder="/companies/financial-games" value={path} onChange={e => setPath(e.target.value)} /></label>
            <label>Ввод<SingleSelect aria-label="Способ ввода" value={params.get("inputMode") || "all"} onChange={v => update({ inputMode: v === "all" ? null : String(v), page: null })}>
              <SingleSelectOption value="all">Любой способ</SingleSelectOption>{Object.entries(modes).map(([k,v]) => <SingleSelectOption key={k} value={k}>{v}</SingleSelectOption>)}
            </SingleSelect></label>
            <label>Итог<SingleSelect aria-label="Итог ответа" value={params.get("outcome") || "all"} onChange={v => update({ outcome: v === "all" ? null : String(v), page: null })}>
              <SingleSelectOption value="all">Все итоги</SingleSelectOption>{Object.entries(outcomes).map(([k,v]) => <SingleSelectOption key={k} value={k}>{v}</SingleSelectOption>)}
            </SingleSelect></label><Button type="submit" variant="secondary">Найти по странице</Button>
          </Flex>
        </Box></form>}
      {!current && <Typography role="status">Загрузка…</Typography>}
      {current?.error && <Typography role="alert">Не удалось открыть диалоги. Проверьте доступ и обновите страницу.</Typography>}
      {current?.list && (current.list.data.length === 0 ? <Typography>По этим условиям диалогов нет.</Typography> :
        <Table colCount={5} rowCount={current.list.data.length + 1}><Thead><Tr>{["Начало", "Страница входа", "Первый вопрос", "Отправок", "Последний итог"].map(t => <Th key={t}><Typography variant="sigma">{t}</Typography></Th>)}</Tr></Thead>
          <Tbody>{current.list.data.map(i => <Tr key={i.conversationId}><Td><Typography>{time(i.startedAt)}</Typography></Td><Td><Typography>{i.pagePath}</Typography></Td>
            <Td><Button variant="tertiary" onClick={() => update({ dialog: i.conversationId, turnPage: null })}>{i.question}</Button></Td>
            <Td><Typography>{i.turns}</Typography></Td><Td><Typography>{outcomes[i.outcome]}</Typography></Td></Tr>)}</Tbody></Table>)}
      {current?.detail?.data.map(t => <TurnCard key={t.turnId} turn={t} />)}
      {paging && pages > 1 && <Flex gap={3}><Button disabled={paging.page <= 1} variant="secondary" onClick={() => update({ [pageKey]: String(paging.page - 1) })}>Назад</Button>
        <Typography>{paging.page} из {pages}</Typography><Button disabled={paging.page >= pages} variant="secondary" onClick={() => update({ [pageKey]: String(paging.page + 1) })}>Далее</Button></Flex>}
    </Flex></Layouts.Content></Layouts.Root>;
}

export default function ConsultantDialogsPage() {
  return <Page.Protect permissions={access}><Journal /></Page.Protect>;
}
