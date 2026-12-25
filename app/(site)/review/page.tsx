import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Review, type ReviewChapter } from "@/components/Review";
import { stillReviewed } from "@/lib/review";

export const metadata = { title: "Check content", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Halaman pengaudit isi. Memuat semua kunci jawaban, jadi hanya hidup di laptop saat npm run dev. */
export default async function Page() {
  if (process.env.NODE_ENV === "development") {
    const { readContent } = await import("@/lib/review-files");
    const { map, files } = await readContent();
    const chapters: ReviewChapter[] = map.chapters.map((chapter) => {
      const items = files.find((f) => f.data.chapter === chapter.id)?.data.items ?? [];
      return {
        chapter,
        skills: chapter.skills.flatMap((id) => {
          const skill = map.skills.find((s) => s.id === id);
          // Tanda lama tidak berlaku lagi kalau isinya sudah diubah.
          const mine = items.filter((i) => i.skill === id).map((i) => (i.status === "human_reviewed" && !stillReviewed(i) ? { ...i, status: "auto_passed" as const } : i));
          return skill ? [{ skill, items: mine }] : [];
        }),
      };
    });
    return <AppShell><main className="panel"><Review chapters={chapters} /></main></AppShell>;
  }
  notFound();
}
