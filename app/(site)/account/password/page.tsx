import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleOnly } from "@/lib/account-example";
import { ChangePassword } from "@/components/Passwords";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.password");

export default async function Page({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  exampleOnly();
  const first = (await searchParams).example === "wrong" ? ({ problem: "wrongNow" } as const) : undefined;
  return <AppShell who="teacher"><main className="panel"><ChangePassword send={pretend} first={first} /></main></AppShell>;
}
