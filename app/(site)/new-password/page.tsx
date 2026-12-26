import { newPassword } from "@/app/(site)/account-actions";
import { NewPassword } from "@/components/Passwords";
import { Shell } from "@/components/Shell";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("reset.title", { robots: { index: false }, referrer: "no-referrer" });

export default async function Page() {
  return <Shell><main className="panel"><NewPassword send={newPassword} /></main></Shell>;
}
