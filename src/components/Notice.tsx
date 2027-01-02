import type { ReactNode } from "react";
import styles from "./Notice.module.css";

/** A whole screen with one sentence, for when there is no page to show. */
export const Notice = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <main className={styles.notice}>
    <h1>{title}</h1>
    <p>{text}</p>
    <div>{children}</div>
  </main>
);
