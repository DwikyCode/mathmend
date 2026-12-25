import { pretend } from "@/app/(site)/account-actions";
import { AppShell } from "@/components/AppShell";
import { ForgotPassword } from "@/components/Passwords";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("forgot.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  // Sampai layanan email dipasang, halaman ini mengatakan fiturnya belum tersedia. ?example=ready menampilkan bentuk jadinya.
  const ready = process.env.NODE_ENV === "development" && (await searchParams).example === "ready";
  return <AppShell><main className="panel"><ForgotPassword send={pretend} ready={ready} /></main></AppShell>;
}
