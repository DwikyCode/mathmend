import { AppShell } from "@/components/AppShell";
import { NewClass } from "@/components/NewClass";

export const metadata = { title: "New class" };

export default function Page() {
  return <AppShell><NewClass /></AppShell>;
}
