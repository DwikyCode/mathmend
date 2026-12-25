import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleOldClasses, exampleOnly } from "@/lib/account-example";
import { MoveClasses } from "@/components/MoveClasses";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("move.title");

export default async function Page() {
  exampleOnly();
  return <AppShell who="teacher"><main className="panel"><MoveClasses classes={exampleOldClasses} send={pretend} /></main></AppShell>;
}
