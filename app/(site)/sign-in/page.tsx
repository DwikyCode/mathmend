import { signIn } from "@/app/(site)/account-actions";
import { Shell } from "@/components/Shell";
import { SignIn } from "@/components/SignIn";
import { readAccount, safeNext } from "@/lib/auth";
import { pageTitle } from "@/lib/lang";
import { redirect } from "next/navigation";

export const generateMetadata = pageTitle("signIn.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? undefined;
  const me = await readAccount();
  if (me?.active) redirect(me.role === "admin" ? "/admin" : (next ?? "/classes"));
  // Akunnya baru saja dinonaktifkan: browser ini masih menyimpan sesinya, jadi alasannya bisa disampaikan.
  const first = me ? ({ problem: "off", contact: process.env.ADMIN_CONTACT_EMAIL || undefined } as const) : undefined;
  return <Shell><main className="panel"><SignIn send={signIn} first={first} next={next} /></main></Shell>;
}
