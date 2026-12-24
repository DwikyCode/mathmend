"use client";

import { useEffect, useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { storeKey, useSync } from "@/lib/quiz-sync";
import type { Sheet } from "@/lib/types";
import { SheetBody, useBlockTitle, useStudent } from "./SheetBody";
import { PickName, StudentTop, useScreen } from "./StudentParts";

type Props = {
  code: string; isOpen: boolean; title: { title_en: string; title_id: string };
  students: { id: string; name: string }[]; sheets: { skill: string; sheet: Sheet }[];
};

const WARNINGS = { taken: "taken", closed: "sheetClosedAsk", none: "sheetNone", goneName: "goneName" } as const;

export function StudentBridge({ code, isOpen, title, students, sheets }: Props) {
  const t = useStudent();
  const { lang } = useLang();
  const blockTitle = useBlockTitle();
  const { state, net, refused, setRefused, update, retry } = useSync("bridge", code);
  const [picked, setPicked] = useState<string | null>(null);
  const [back, setBack] = useState(false);
  /** Bagian latihan yang jawabannya sudah dibuka. */
  const [shown, setShown] = useState<number[]>([]);

  useEffect(() => {
    // Di HP yang tadi dipakai untuk kuis, namanya langsung terpilih.
    try {
      const before = JSON.parse(localStorage.getItem(storeKey("quiz", code)) ?? "null")?.studentId;
      if (typeof before === "string") setPicked((now) => now ?? before);
    } catch {
      // Data lama rusak: siswa memilih namanya sendiri.
    }
  }, [code]);

  const sheet = sheets.find((s) => s.skill === state?.skill)?.sheet;
  const index = state?.index ?? 0;
  const parts = sheet?.blocks.length ?? 0;
  const step = !state?.studentId || (state.skill && !sheet) ? "name" : !sheet ? "opening" : index >= parts ? "end" : "part";
  const heading = useScreen(`${step}:${step === "part" ? index : ""}`);
  const name = t("sheetTitle");

  if (step === "name") {
    const missing = Boolean(state?.skill) && isOpen;
    return (
      <PickName
        title={name} before={t("before", { chapter: pick(title, "title", lang) })} heading={heading} ready={state !== null}
        warning={refused ? t(WARNINGS[refused]) : missing ? t("sheetNone") : undefined}
        students={students} picked={picked} onPick={setPicked}
        onStart={() => { setRefused(null); setShown([]); update({ studentId: picked, skill: null, index: 0 }, 0); }}
        closed={isOpen ? undefined : { title: t("sheetClosedTitle"), text: t("sheetClosedAsk") }}
      >
        <p>{t("sheetIntro")}</p>
      </PickName>
    );
  }

  if (step === "opening") {
    return (
      <main className="sq">
        <StudentTop title={name} />
        <div className="sq-body">
          <h1 ref={heading} tabIndex={-1}>{t("sheetOpening")}</h1>
          {net === "offline" && <p role="status">{t("sheetOpeningText")}</p>}
        </div>
        {net === "offline" && <div className="sq-foot"><button type="button" className="btn" onClick={retry}>{t("retry")}</button></div>}
      </main>
    );
  }

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  if (step === "end") {
    return (
      <main className="sq">
        <StudentTop title={name} onBack={() => go(parts - 1)} />
        <div className="sq-body sq-slide">
          <h1 ref={heading} tabIndex={-1}>{t("sheetEnd")}</h1>
          <p>{t("sheetEndText")}</p>
        </div>
      </main>
    );
  }

  const block = sheet!.blocks[index];
  const hidden = block.kind === "try" && !shown.includes(index);
  return (
    <main className="sq">
      <StudentTop title={name} onBack={index > 0 ? () => go(index - 1) : undefined} />
      <div className="sq-body">
        <p className="sq-count">{t("part")}<strong>{index + 1}/{parts}</strong></p>
        <div className="sq-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(index + 1) / parts})` }} /></div>
        <div key={index} className={back ? "sq-slide prev" : "sq-slide"}>
          {index === 0 && <p className="sq-note sq-goal">{pick(sheet!, "text", lang)}</p>}
          <h1 ref={heading} tabIndex={-1}>{blockTitle(block)}</h1>
          {block.kind === "try" && <p className="sq-note">{t("tryHint")}</p>}
          <SheetBody block={block} answer={!hidden} />
          {hidden && pick(block, "answer", lang) && (
            <button type="button" className="btn light sq-show" onClick={() => setShown([...shown, index])}>{t("showAnswer")}</button>
          )}
        </div>
      </div>
      <div className="sq-foot">
        <button type="button" className="btn" onClick={() => go(index + 1)}>{t("next")}</button>
      </div>
    </main>
  );
}
