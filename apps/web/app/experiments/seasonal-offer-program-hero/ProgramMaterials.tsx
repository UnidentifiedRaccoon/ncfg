import { ChartColumn, ClipboardList, Mail, Video } from "lucide-react";
import Image from "next/image";

import { programMaterials, programOrder } from "./program-materials";
import styles from "./program-hero.module.css";

const materialOrder = {
  below: programOrder,
  side: ["webinar", "survey", "email", "report"],
} as const;

const materials = {
  webinar: {
    Icon: Video,
    content: (
      <>
        <div className={styles.slide}>
          <p>Как собрать финансовую подушку</p>
          <ul className={styles.slideTopics} aria-label="План вебинара">
            <li>Расходы</li>
            <li>Резерв</li>
            <li>План</li>
          </ul>
        </div>
        <p className={styles.webinarDuration}>60 минут</p>
      </>
    ),
  },
  survey: {
    Icon: ClipboardList,
    content: (
      <div className={styles.document}>
        <p className={styles.documentTitle}>Есть ли у вас финансовый резерв?</p>
        <ul className={styles.answers} aria-label="Варианты ответа">
          <li>Да</li>
          <li>Пока нет</li>
        </ul>
        <p className={styles.note}>Анонимный замер</p>
      </div>
    ),
  },
  email: {
    Icon: Mail,
    content: (
      <div className={styles.document}>
        <p className={styles.emailTo}>Кому <span>Сотрудникам</span></p>
        <p className={styles.documentTitle}>Приглашаем на вебинар</p>
        <p className={styles.note}>Как собрать финансовую подушку</p>
      </div>
    ),
  },
  report: {
    Icon: ChartColumn,
    content: (
      <div className={styles.document}>
        <p className={styles.documentTitle}>Индекс финансового благополучия</p>
        <div className={styles.chart} aria-label="Пример сравнения двух замеров" role="img">
          <div className={styles.chartItem}><i />Старт</div>
          <div className={styles.chartItem}><i />Итог</div>
        </div>
        <p className={styles.note}>Условные данные</p>
      </div>
    ),
  },
};

interface ProgramMaterialsProps {
  layout: keyof typeof materialOrder;
}

export function ProgramMaterials({ layout }: ProgramMaterialsProps) {
  return (
    <div className={styles.materials} role="group" aria-label="Примеры материалов программы">
      {materialOrder[layout].map((kind) => {
        const { Icon, content } = materials[kind];
        const { label, image } = programMaterials[kind];

        return (
          <figure className={styles.material} data-material={kind} key={kind}>
            <figcaption className={styles.caption}>
              {layout === "side" && <Icon size={17} aria-hidden="true" />}
              {label}
            </figcaption>
            {layout === "below" ? (
              <Image
                src={image}
                alt=""
                width={image.width}
                height={image.height}
                sizes="(max-width: 679px) 60vw, (max-width: 1199px) 30vw, 310px"
                className={styles.illustration}
              />
            ) : content}
          </figure>
        );
      })}
    </div>
  );
}
