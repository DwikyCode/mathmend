import { AppShell } from "@/components/AppShell";
import { ClassList } from "@/components/ClassList";
import { listClasses } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("classes.title");

export default async function Page() {
  const rows = (await listClasses()).map(({ latest, ...room }) => ({ ...room, latest: latest && { id: latest.id, code: latest.code, isOpen: latest.is_open, finished: latest.finished, ...quizLabels(latest) } }));
  return <AppShell><ClassList classes={rows} /></AppShell>;
}
