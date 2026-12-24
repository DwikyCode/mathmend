import { Students } from "@/components/Students";
import { listStudents, requireClass } from "@/lib/data";

export const metadata = { title: "Students" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  return <Students room={room} students={await listStudents(room.id)} />;
}
