"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";

export const LANG_COOKIE = "mm_lang";
const Context = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, set] = useState(initial);
  const setLang = useCallback((l: Lang) => {
    set(l);
    document.documentElement.lang = l;
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  return <Context.Provider value={{ lang, setLang }}>{children}</Context.Provider>;
}

export const useLang = () => useContext(Context);

export type Vars = Record<string, string | number>;
export function fill(text: string, vars?: Vars): string {
  return vars ? text.replace(/\{(\w+)\}/g, (whole, k) => String(vars[k] ?? whole)) : text;
}

/** Mengambil teks dari kamus sesuai bahasa yang dipilih. */
export function useDict<K extends string>(dicts: Record<Lang, Record<K, string>>) {
  const { lang } = useLang();
  return useCallback((key: K, vars?: Vars) => fill(dicts[lang][key], vars), [dicts, lang]);
}

/** Spasi di dalam kurung pendek, misalnya (x + 2), di sekitar × dan ÷, dan di "Bab 4" dibuat tetap supaya tidak terpotong di ujung baris. */
export const holdMath = (text: string) =>
  text.replace(/\([^()]{1,14}\)/g, (m) => m.replaceAll(" ", "\u00a0")).replace(/ ([×÷]) /g, "\u00a0$1\u00a0").replace(/\b(Bab|Chapter) (?=\d)/g, "$1\u00a0");

/** Memilih versi bahasa dari isi, misalnya text_en atau text_id. */
export function pick<F extends string>(o: { [P in `${F}_en` | `${F}_id`]?: string }, field: F, lang: Lang): string {
  return (o as Record<string, string | undefined>)[`${field}_${lang}`] ?? "";
}
