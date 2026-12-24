"use client";

import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { siteDicts, type SiteKey } from "@/lib/site-text";

type Props = { as?: "span" | "div"; text?: SiteKey; children?: (t: (key: SiteKey) => string) => ReactNode };

/**
 * Menumpuk teks Inggris dan Indonesia di tempat yang sama; hanya bahasa terpilih yang terlihat.
 * Ruangnya selalu mengikuti teks yang lebih panjang, jadi tata letak tidak bergeser saat bahasa diganti.
 */
export function Both({ as: Tag = "span", text, children }: Props) {
  const { lang } = useLang();
  return (
    <Tag className="both">
      {(["en", "id"] as const).map((l) => (
        <Tag key={l} lang={l} aria-hidden={l !== lang || undefined} className={l === lang ? undefined : "off"}>
          {text ? siteDicts[l][text] : children?.((key) => siteDicts[l][key])}
        </Tag>
      ))}
    </Tag>
  );
}
