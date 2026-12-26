import { ClassHead } from "@/components/ClassHead";
import { Students } from "@/components/Students";
import { classDb, listStudents, requireClass } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nav.students");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  return (
    <>
      <ClassHead classId={room.id} at="students" />
      <main className="panel"><Students room={room} students={await listStudents(room.id, await classDb(room.id))} /></main>
    </>
  );
}
