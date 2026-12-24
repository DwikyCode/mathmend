import { Students } from "@/components/Students";
import { listStudents, requireClass } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("tab.students");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  return <Students room={room} students={await listStudents(room.id)} />;
}
