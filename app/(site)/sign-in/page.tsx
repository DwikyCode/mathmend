import { signIn } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { SignIn } from "@/components/SignIn";
import type { AccountProblem } from "@/lib/account";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("signIn.title");

type Props = { searchParams: Promise<{ example?: string }> };

export default async function Page({ searchParams }: Props) {
  // SEMENTARA: ?example=wrong menampilkan contoh pesan saat npm run dev. Dihapus setelah tersambung.
  const { example } = await searchParams;
  const first = process.env.NODE_ENV === "development" && example ? { problem: example as AccountProblem, wait: example === "wait" ? 60 : 0, contact: process.env.ADMIN_CONTACT_EMAIL } : undefined;
  return <AppShell><main className="panel"><SignIn send={signIn} first={first} /></main></AppShell>;
}
