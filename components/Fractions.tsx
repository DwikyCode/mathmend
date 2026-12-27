import { Fragment, type ReactNode } from "react";

/** Satu pecahan bersusun. Garis miringnya tetap ada untuk pembaca layar dan saat disalin. */
export const Stacked = ({ top, bottom }: { top: ReactNode; bottom: ReactNode }) => <span className="frac"><span>{top}</span><i>/</i><span>{bottom}</span></span>;

/** Teks yang pecahannya, misalnya 3/4, ditulis bersusun seperti di buku. */
export const Fractions = ({ text }: { text: string }) =>
  text.split(/(?<![\d/])(\d+\/\d+)(?![\d/])/).map((part, i) => {
    const [top, bottom] = part.split("/");
    return <Fragment key={i}>{i % 2 ? <Stacked top={top} bottom={bottom} /> : part}</Fragment>;
  });
