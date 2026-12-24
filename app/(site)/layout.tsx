import { Lexend } from "next/font/google";
import type { ReactNode } from "react";
import "./site.css";

const font = Lexend({ subsets: ["latin"], display: "swap" });

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <div className={`site ${font.className}`}>{children}</div>;
}
