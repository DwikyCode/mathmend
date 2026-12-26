import { setTeacherActive } from "@/app/(site)/account-actions";
import { AdminTeacher } from "@/components/Admin";
import { Shell } from "@/components/Shell";
import { requireTeacherRow } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nav.teachers");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Shell><main className="panel"><AdminTeacher teacher={await requireTeacherRow((await params).id)} setActive={setTeacherActive} /></main></Shell>;
}
