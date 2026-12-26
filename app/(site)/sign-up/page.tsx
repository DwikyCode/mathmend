import { signUp } from "@/app/(site)/account-actions";
import { Shell } from "@/components/Shell";
import { SignUp } from "@/components/SignUp";
import { readAccount, safeNext } from "@/lib/auth";
import { pageTitle } from "@/lib/lang";
import { redirect } from "next/navigation";

export const generateMetadata = pageTitle("signUp.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? undefined;
  const me = await readAccount();
  if (me?.active) redirect(me.role === "admin" ? "/admin" : (next ?? "/classes"));
  return <Shell><main className="panel"><SignUp send={signUp} next={next} /></main></Shell>;
}
