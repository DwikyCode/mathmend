import { AppShell } from "@/components/AppShell";
import { ClassList } from "@/components/ClassList";
import { listClasses } from "@/lib/data";
import { quizLabels } from "@/lib/labels";

export const metadata = { title: "Classes" };

export default async function Page() {
  const rows = (await listClasses()).map(({ latest, ...room }) => ({ ...room, latest: latest && { id: latest.id, finished: latest.finished, ...quizLabels(latest) } }));
  return <AppShell><ClassList classes={rows} /></AppShell>;
}
