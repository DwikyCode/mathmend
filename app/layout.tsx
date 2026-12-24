import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LangProvider } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MathMend", template: "%s | MathMend" },
  description: "Check the foundations before the next chapter.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d2b64" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang: Lang = (await cookies()).get("mm_lang")?.value === "id" ? "id" : "en";
  return (
    <html lang={lang}>
      <body>
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
