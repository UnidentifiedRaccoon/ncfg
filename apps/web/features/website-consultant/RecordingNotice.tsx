import styles from "./consultant-panel.module.css";

export function RecordingNotice() {
  return (
    <p className={styles.notice}>
      НЦФГ бессрочно хранит переписку для проверки качества ответов. Пожалуйста, не указывайте личные данные.{" "}
      <a href="/politika-konfidencialnosti" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>
    </p>
  );
}
