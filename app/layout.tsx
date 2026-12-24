import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LangProvider } from "@/lib/i18n";
import { readLang } from "@/lib/lang";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MathMend", template: "%s | MathMend" },
  description: "Check the foundations before the next chapter.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d2b64" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await readLang();
  return (
    <html lang={lang}>
      <body>
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
