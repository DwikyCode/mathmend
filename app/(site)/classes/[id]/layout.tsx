import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { findClass } from "@/lib/data";

export default async function ClassLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const room = await findClass((await params).id);
  return <Shell demo={room?.is_sample}>{children}</Shell>;
}
