import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleOnly, exampleTeacher } from "@/lib/account-example";
import { AdminDelete } from "@/components/Admin";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("admin.delete");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  exampleOnly();
  return <AppShell who="admin"><main className="panel"><AdminDelete teacher={exampleTeacher((await params).id)} send={pretend} /></main></AppShell>;
}
