import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleOnly, exampleTeacher } from "@/lib/account-example";
import { AdminTeacher } from "@/components/Admin";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nav.teachers");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  exampleOnly();
  return <AppShell who="admin"><main className="panel"><AdminTeacher teacher={exampleTeacher((await params).id)} setActive={pretend} /></main></AppShell>;
}
