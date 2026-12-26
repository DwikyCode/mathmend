import type { ReactNode } from "react";
import { readAccount } from "@/lib/auth";
import { AppShell } from "./AppShell";

/** Kepala halaman guru dengan menu sesuai siapa yang sedang masuk. */
export async function Shell({ children }: { children: ReactNode }) {
  const me = await readAccount();
  return <AppShell who={me?.active ? me.role : undefined}>{children}</AppShell>;
}
