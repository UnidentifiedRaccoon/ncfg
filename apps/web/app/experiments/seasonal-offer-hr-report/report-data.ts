export const audience = {
  invited: 250,
  attended: 186,
  totalQuestions: 43,
  deductionQuestions: 16,
  openingResponses: 128,
  closingResponses: 114,
};

export const webinars = [
  { month: "Фев", topic: "Личные финансы", attended: 106, rating: 4.6 },
  { month: "Мар", topic: "Налоговые вычеты", attended: 142, rating: 4.9 },
  { month: "Апр", topic: "Финансовая безопасность", attended: 123, rating: 4.8 },
  { month: "Май", topic: "Кредиты и долги", attended: 101, rating: 4.7 },
  { month: "Июн", topic: "Сбережения и инвестиции", attended: 94, rating: 4.6 },
  { month: "Сен", topic: "Финансовая защита семьи", attended: 98, rating: 4.8 },
  { month: "Окт", topic: "Будущий доход и пенсия", attended: 82, rating: 4.5 },
  { month: "Ноя", topic: "Финансовые услуги и права", attended: 86, rating: 4.7 },
];

const resilience = { name: "Финансовая устойчивость", start: 43, end: 82 };

export const dimensions = [
  { name: "Контроль текущих финансов", start: 56, end: 89 },
  { name: "Долговая нагрузка", start: 51, end: 83 },
  resilience,
  { name: "Цели и будущее", start: 52, end: 88 },
  { name: "Защищённость", start: 60, end: 90 },
  { name: "Знания и поведение", start: 61, end: 91 },
  { name: "Финансовый стресс", start: 45, end: 84 },
  { name: "Корпоративный контур", start: 64, end: 89 },
];

export const reportTitle = "Финансовое здоровье команды";

export const deductionRecommendation = {
  title: "Налоговые вычеты",
  finding: `${audience.deductionQuestions} из ${audience.totalQuestions} вопросов сотрудников касались налоговых вычетов, в том числе за лечение.`,
  action: "Провести практикум по подготовке документов.",
};

export const recommendations = [
  deductionRecommendation,
  {
    title: "Финансовый резерв",
    finding: `Устойчивость — ${resilience.end} балла, самый низкий показатель.`,
    action: "Разобрать, как рассчитать и накопить резерв семьи.",
  },
];

export function averageIndex(period: "start" | "end") {
  return Math.round(dimensions.reduce((sum, row) => sum + row[period], 0) / dimensions.length);
}
