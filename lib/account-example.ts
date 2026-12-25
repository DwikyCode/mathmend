import "server-only";
import { notFound } from "next/navigation";
import type { Teacher } from "@/components/Admin";

// SEMENTARA: data karangan untuk melihat tampilan saat npm run dev. Dihapus setelah halamannya tersambung.

/** Halaman yang belum tersambung tidak boleh terbuka di website sungguhan. */
export function exampleOnly() {
  if (process.env.NODE_ENV !== "development") notFound();
}

export const exampleMe = { name: "Ani Lestari", email: "ani.lestari@contoh.test" };
export const exampleAdmin = { name: "Pengelola", email: "pengelola@contoh.test" };
export const exampleLoss = { classes: ["7A", "7B", "7C"], students: 86, quizzes: 5 };
export const exampleOldClasses = [
  { id: "a", name: "7A", students: 30, created_at: "2026-12-24T03:00:00Z" },
  { id: "b", name: "7B", students: 28, created_at: "2026-12-24T04:00:00Z" },
  { id: "c", name: "7D Bu Rina", students: 31, created_at: "2026-12-25T02:00:00Z" },
];
export const exampleTeachers: Teacher[] = [
  { id: "1", name: "Ani Lestari", email: "ani.lestari@contoh.test", active: true, created_at: "2026-12-25T03:00:00Z", classes: 3 },
  { id: "2", name: "Budi Santoso", email: "budi.santoso@contoh.test", active: true, created_at: "2026-12-25T02:00:00Z", classes: 1 },
  { id: "3", name: "Muhammad Rizky Kurniawan Hidayat", email: "muhammad.rizky.kurniawan@smpn1.contoh.test", active: false, created_at: "2026-12-24T08:00:00Z", classes: 2 },
  { id: "4", name: "Dewi", email: "dewi@contoh.test", active: true, created_at: "2026-12-24T05:00:00Z", classes: 0 },
];
export const exampleTeacher = (id: string) => exampleTeachers.find((x) => x.id === id) ?? notFound();
