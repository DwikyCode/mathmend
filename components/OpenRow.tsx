"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

type Props = {
  href: string; label: string; name: string; children: ReactNode;
  /** Tombol utama berwarna penuh. */
  main?: boolean;
  /** Tujuan kedua, di sebelah kiri tombol utama. */
  more?: { href: string; label: string };
};

/** Baris tabel yang bisa diklik di mana saja, dengan tombol yang jelas di ujung kanan. */
export function OpenRow({ href, label, name, children, main = false, more }: Props) {
  const router = useRouter();
  return (
    <tr
      className="open-row"
      onClick={(e) => {
        // Tombolnya sudah berupa link; klik kanan, klik tengah, dan memilih teks tetap seperti biasa.
        if (!(e.target as Element).closest("a") && !window.getSelection()?.toString()) router.push(href);
      }}
    >
      {children}
      <td className="open-cell">
        {more && <Link href={more.href} className="btn light" aria-label={`${more.label}: ${name}`}>{more.label}</Link>}
        <Link href={href} className={main ? "btn" : "btn light"} aria-label={`${label}: ${name}`}>{label}</Link>
      </td>
    </tr>
  );
}
