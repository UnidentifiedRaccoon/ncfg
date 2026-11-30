import Image from "next/image";

import styles from "./report.module.css";

export function ReportBrand() {
  return <span className={styles.brand}><Image src="/logo.svg" alt="" width={32} height={42} />НЦФГ</span>;
}
