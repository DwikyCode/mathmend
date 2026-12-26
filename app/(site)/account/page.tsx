import { signOut } from "@/app/(site)/account-actions";
import { MyAccount } from "@/components/MyAccount";
import { Shell } from "@/components/Shell";
import { requireAccount } from "@/lib/auth";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.title");

export default async function Page() {
  const { name, email, role } = await requireAccount("/account");
  return <Shell><main className="panel"><MyAccount me={{ name, email }} admin={role === "admin"} signOut={signOut} /></main></Shell>;
}
