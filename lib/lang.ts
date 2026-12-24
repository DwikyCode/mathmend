import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { Lang } from "@/lib/types";
import en from "@/messages/site.en.json";
import id from "@/messages/site.id.json";

/** Bahasa yang dipilih di perangkat ini, Inggris sebagai bawaan. Nama cookie-nya sama dengan LANG_COOKIE di i18n.tsx. */
export async function readLang(): Promise<Lang> {
  return (await cookies()).get("mm_lang")?.value === "id" ? "id" : "en";
}

/** Judul tab browser dalam bahasa yang dipilih. */
export const pageTitle = (key: keyof typeof en, more?: Metadata) => async (): Promise<Metadata> => ({
  ...more,
  title: ((await readLang()) === "id" ? id : en)[key],
});
