import { deleteMyAccount } from "@/app/(site)/account-actions";
import { DeleteAccount } from "@/components/MyAccount";
import { Shell } from "@/components/Shell";
import { requireTeacher } from "@/lib/auth";
import { countLoss } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("me.delete");

export default async function Page() {
  const { me, via } = await requireTeacher("/account/delete");
  return <Shell><main className="panel"><DeleteAccount me={{ name: me.name, email: me.email }} loss={await countLoss(via)} send={deleteMyAccount} /></main></Shell>;
}
