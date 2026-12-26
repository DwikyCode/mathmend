import { deleteTeacher } from "@/app/(site)/account-actions";
import { AdminDelete } from "@/components/Admin";
import { Shell } from "@/components/Shell";
import { requireTeacherRow } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("admin.delete");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Shell><main className="panel"><AdminDelete teacher={await requireTeacherRow((await params).id)} send={deleteTeacher} /></main></Shell>;
}
