import { moveClasses } from "@/app/(site)/account-actions";
import { MoveClasses } from "@/components/MoveClasses";
import { Shell } from "@/components/Shell";
import { requireTeacher } from "@/lib/auth";
import { listOldClasses } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("move.title");

export default async function Page() {
  await requireTeacher("/move-classes");
  return <Shell><main className="panel"><MoveClasses classes={await listOldClasses()} send={moveClasses} /></main></Shell>;
}
