"use client";

import en from "@/messages/site.en.json";
import id from "@/messages/site.id.json";
import { useDict } from "@/lib/i18n";

export type SiteKey = keyof typeof en;
const dicts = { en, id };
export const useSite = () => useDict<SiteKey>(dicts);
