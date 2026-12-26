import { NewClass } from "@/components/NewClass";
import { Shell } from "@/components/Shell";
import { requireTeacher } from "@/lib/auth";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("new.title");

export default async function Page() {
  // Guru baru lebih sering datang ke sini, jadi yang belum masuk dibawa ke Daftar.
  await requireTeacher("/classes/new", "/sign-up");
  return <Shell><main className="panel"><NewClass /></main></Shell>;
}
