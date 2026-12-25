import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleMe, exampleOnly } from "@/lib/account-example";
import { NewPassword } from "@/components/Passwords";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("reset.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  exampleOnly();
  const expired = (await searchParams).example === "expired";
  return <AppShell><main className="panel"><NewPassword send={pretend} email={expired ? undefined : exampleMe.email} /></main></AppShell>;
}
