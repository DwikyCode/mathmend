import { AppShell } from "@/components/AppShell";
import { ClassList } from "@/components/ClassList";
import { listClasses } from "@/lib/data";

export const metadata = { title: "Classes" };

export default async function Page() {
  return <AppShell><ClassList classes={await listClasses()} /></AppShell>;
}
