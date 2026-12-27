import { cookies } from "next/headers";
import { Home } from "@/components/Home";
import { REFRESH } from "@/lib/session";

export default async function Page() {
  // Hanya untuk tulisan tombolnya; izinnya tetap diperiksa di halaman kelas.
  return <Home known={(await cookies()).has(REFRESH)} />;
}
