import { webinarTopics } from "../seasonal-offer-2027/preview/content";
import sheets from "./topics.module.css";
import wall from "./wall-calendar.module.css";

export function Calendar({ variant = "sheets" }: { variant?: "sheets" | "wall" }) {
  const styles = variant === "wall" ? wall : sheets;
  const Heading = variant === "wall" ? "h3" : "h2";
  return (
    <ol className={styles.calendar} aria-label="Календарь вебинаров на 2027 год">
      {webinarTopics.map(({ month, title, description }) => (
        <li key={month} className={styles.sheet}>
          <div className={styles.sheetDate}>{month}{variant === "sheets" && <span aria-hidden="true">2027</span>}</div>
          <div className={styles.sheetCopy}>
            <Heading>{title}</Heading>
            <p>{description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
