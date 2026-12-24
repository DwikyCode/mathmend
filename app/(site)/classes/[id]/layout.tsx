import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requireClass } from "@/lib/data";

export default async function ClassLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id, name, is_sample } = await requireClass((await params).id);
  return <AppShell room={{ id, name, is_sample }}>{children}</AppShell>;
}
