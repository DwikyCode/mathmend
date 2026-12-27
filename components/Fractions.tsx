import { Fragment, type ReactNode } from "react";

/** Satu pecahan bersusun. Garis miringnya tetap ada untuk pembaca layar dan saat disalin. */
export const Stacked = ({ top, bottom }: { top: ReactNode; bottom: ReactNode }) => <span className="frac"><span>{top}</span><i>/</i><span>{bottom}</span></span>;

const FRACTION = /(?<![\d/])(\d+\/\d+)(?![\d/])/;

/** Teks yang pecahannya, misalnya 3/4, ditulis bersusun seperti di buku. Hitungan dengan spasi tetap (holdStep, holdMath) tidak dipotong di tengah. */
export const Fractions = ({ text }: { text: string }) =>
  text.split(/([ \n]+)/).map((word, i) => {
    if (!FRACTION.test(word)) return <Fragment key={i}>{word}</Fragment>;
    return (
      <span key={i} className="hold">
        {word.split(FRACTION).map((part, n) => {
          const [top, bottom] = part.split("/");
          return <Fragment key={n}>{n % 2 ? <Stacked top={top} bottom={bottom} /> : part}</Fragment>;
        })}
      </span>
    );
  });
