import { AppShell } from "@/components/AppShell";
import { exampleOnly, exampleTeachers } from "@/lib/account-example";
import { AdminTeachers } from "@/components/Admin";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nav.teachers");

export default async function Page() {
  exampleOnly();
  return <AppShell who="admin"><main className="panel"><AdminTeachers teachers={exampleTeachers} /></main></AppShell>;
}
