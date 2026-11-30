import newsletterImage from "./images/newsletter.webp";
import reportImage from "./images/report.webp";
import surveyImage from "./images/survey.webp";
import webinarImage from "./images/webinar.webp";

export const programMaterials = {
  email: {
    label: "Рассылка",
    description: "Получите готовые письма с приглашением на вебинар",
    image: newsletterImage,
  },
  webinar: {
    label: "Вебинар",
    description: "Пригласите команду на встречу с экспертом",
    image: webinarImage,
  },
  survey: {
    label: "Анкета",
    description: "Запустите анонимные опросы, чтобы узнать, какие вопросы волнуют сотрудников",
    image: surveyImage,
  },
  report: {
    label: "Отчет",
    description: "Наблюдайте за изменением финансового здоровья команды",
    image: reportImage,
  },
} as const;

export const programOrder = ["email", "webinar", "survey", "report"] as const;
