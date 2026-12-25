import { signUp } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { SignUp } from "@/components/SignUp";
import type { AccountProblem } from "@/lib/account";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("signUp.title");

type Props = { searchParams: Promise<{ example?: string }> };

export default async function Page({ searchParams }: Props) {
  // SEMENTARA: ?example=wrong menampilkan contoh pesan saat npm run dev. Dihapus setelah tersambung.
  const { example } = await searchParams;
  const first = process.env.NODE_ENV === "development" && example ? { problem: example as AccountProblem, wait: example === "wait" ? 60 : 0 } : undefined;
  return <AppShell><main className="panel"><SignUp send={signUp} first={first} /></main></AppShell>;
}
