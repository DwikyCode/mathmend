import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";

export default function ClassLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
