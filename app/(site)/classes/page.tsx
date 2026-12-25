import { AppShell } from "@/components/AppShell";
import { ClassList } from "@/components/ClassList";
import { listClasses } from "@/lib/data";
import { quizCard } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("classes.title");

export default async function Page() {
  const rows = (await listClasses()).map(({ latest, ...room }) => ({ ...room, latest: latest && quizCard(latest) }));
  return <AppShell><main className="panel"><ClassList classes={rows} /></main></AppShell>;
}
