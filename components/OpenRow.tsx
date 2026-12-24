"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { CopyButton } from "./CopyButton";

type Props = {
  /** Tujuan saat barisnya diklik. */
  href: string; label: string; name: string; children: ReactNode;
  /** Link siswa. Kalau diisi, tombol utamanya menyalin link ini, bukan membuka `href`. */
  copy?: string;
  /** Tombol utama berwarna penuh. */
  main?: boolean;
  /** Tujuan kedua, di sebelah kiri tombol utama. */
  more?: { href: string; label: string };
};

/** Baris tabel yang bisa diklik di mana saja, dengan tombol yang jelas di ujung kanan. */
export function OpenRow({ href, label, name, children, copy, main = false, more }: Props) {
  const router = useRouter();
  const style = main ? "btn" : "btn light";
  return (
    <tr
      className="open-row"
      onClick={(e) => {
        // Tombolnya bekerja sendiri; klik kanan, klik tengah, dan memilih teks tetap seperti biasa.
        if (!(e.target as Element).closest("a, button") && !window.getSelection()?.toString()) router.push(href);
      }}
    >
      {children}
      <td className="open-cell">
        {more && <Link href={more.href} className="btn light" aria-label={`${more.label}: ${name}`}>{more.label}</Link>}
        {copy ? <CopyButton path={copy} label="quiz.copy" className={style} name={name} /> : <Link href={href} className={style} aria-label={`${label}: ${name}`}>{label}</Link>}
      </td>
    </tr>
  );
}
