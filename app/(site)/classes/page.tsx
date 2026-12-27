import { ClassList } from "@/components/ClassList";
import { Shell } from "@/components/Shell";
import { requireTeacher } from "@/lib/auth";
import { listClasses, offeredClasses } from "@/lib/data";
import { quizCard } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("classes.title");

export default async function Page() {
  const { me } = await requireTeacher("/classes");
  const [classes, old] = await Promise.all([listClasses(), offeredClasses(me.user_id)]);
  const rows = classes.map(({ latest, ...room }) => ({ ...room, latest: latest && quizCard(latest) }));
  return <Shell><main className="panel"><ClassList classes={rows} old={old.length} /></main></Shell>;
}
