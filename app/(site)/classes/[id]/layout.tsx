import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requireClass } from "@/lib/data";

export default async function ClassLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await requireClass((await params).id);
  return <AppShell classId={id}>{children}</AppShell>;
}
