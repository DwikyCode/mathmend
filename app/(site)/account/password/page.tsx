import { changePassword } from "@/app/(site)/account-actions";
import { ChangePassword } from "@/components/Passwords";
import { Shell } from "@/components/Shell";
import { requireAccount } from "@/lib/auth";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.password");

export default async function Page() {
  await requireAccount("/account/password");
  return <Shell><main className="panel"><ChangePassword send={changePassword} /></main></Shell>;
}
