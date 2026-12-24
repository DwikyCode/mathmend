import { redirect } from "next/navigation";

/** Link lembar latihan yang lama. Sekarang kuis dan lembar latihan memakai satu link. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  redirect(`/q/${encodeURIComponent((await params).code)}`);
}
