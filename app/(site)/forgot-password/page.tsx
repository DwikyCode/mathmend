import { forgotPassword } from "@/app/(site)/account-actions";
import { ForgotPassword } from "@/components/Passwords";
import { Shell } from "@/components/Shell";
import { pageTitle } from "@/lib/lang";
import { connection } from "next/server";

export const generateMetadata = pageTitle("forgot.title");

export default async function Page() {
  // Dibaca setiap kali dibuka, supaya pengaturan server langsung berlaku.
  await connection();
  const ready = process.env.PASSWORD_RESET_EMAIL === "on";
  return <Shell><main className="panel"><ForgotPassword send={forgotPassword} ready={ready} contact={process.env.ADMIN_CONTACT_EMAIL || undefined} /></main></Shell>;
}
