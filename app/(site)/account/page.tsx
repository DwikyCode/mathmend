import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleAdmin, exampleMe, exampleOnly } from "@/lib/account-example";
import { MyAccount } from "@/components/MyAccount";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  exampleOnly();
  const admin = (await searchParams).example === "admin";
  return <AppShell who={admin ? "admin" : "teacher"}><main className="panel"><MyAccount me={admin ? exampleAdmin : exampleMe} admin={admin} signOut={pretend} /></main></AppShell>;
}
