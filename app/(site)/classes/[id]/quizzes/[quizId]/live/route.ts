// Dicek halaman guru setiap beberapa detik. Hanya memberi sidik keadaannya, tanpa nama atau nilai siswa.
// Alamatnya di bawah /classes supaya sesi guru ikut diperpanjang (proxy.ts) selama halamannya terbuka.
import { isId, listAttempts, listBridgeAttempts, ownClass } from "@/lib/data";
import { stampOf } from "@/lib/live";
import { must } from "@/lib/supabase";

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; quizId: string }> }) {
  try {
    const { id, quizId } = await params;
    const owned = await ownClass(id);
    if (!owned || !isId(quizId)) return answer({}, 404);
    const [quiz, attempts, opened] = await Promise.all([
      owned.via.from("quizzes").select("id").eq("id", quizId).eq("class_id", owned.id).maybeSingle(),
      listAttempts(quizId, undefined, owned.via), listBridgeAttempts(quizId, undefined, owned.via),
    ]);
    return must(quiz) ? answer({ stamp: stampOf(attempts, opened) }) : answer({}, 404);
  } catch (e) {
    console.error(e);
    return answer({}, 500);
  }
}
