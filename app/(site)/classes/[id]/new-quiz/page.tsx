import { notFound } from "next/navigation";
import { ClassHead } from "@/components/ClassHead";
import { NewQuiz } from "@/components/NewQuiz";
import { getMap, QUESTIONS_PER_SKILL, readySkillIds } from "@/lib/content";
import { requireClass } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

/** Menulis dan memeriksa satu materi dengan AI bisa lebih dari satu menit. */
export const maxDuration = 300;

export const generateMetadata = pageTitle("nq.title");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  const map = getMap(room.grade) ?? notFound();
  return (
    <>
      <ClassHead classId={room.id} at="new" />
      <main className="panel"><NewQuiz classId={room.id} chapters={map.chapters} skills={map.skills} ready={readySkillIds(room.grade)} perSkill={QUESTIONS_PER_SKILL} /></main>
    </>
  );
}
