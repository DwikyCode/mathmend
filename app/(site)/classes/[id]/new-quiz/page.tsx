import { notFound } from "next/navigation";
import { NewQuiz } from "@/components/NewQuiz";
import { getMap, QUESTIONS_PER_SKILL, readySkillIds } from "@/lib/content";
import { requireClass } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nq.title");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  const map = getMap(room.grade) ?? notFound();
  return <NewQuiz classId={room.id} className={room.name} chapters={map.chapters} skills={map.skills} ready={readySkillIds(room.grade)} perSkill={QUESTIONS_PER_SKILL} />;
}
