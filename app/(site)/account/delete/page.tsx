import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { exampleLoss, exampleMe, exampleOnly } from "@/lib/account-example";
import { DeleteAccount } from "@/components/MyAccount";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.delete");

export default async function Page() {
  exampleOnly();
  return <AppShell who="teacher"><main className="panel"><DeleteAccount me={exampleMe} loss={exampleLoss} send={pretend} /></main></AppShell>;
}
