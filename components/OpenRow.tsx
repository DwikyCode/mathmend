"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

type Props = { /** Tujuan saat barisnya diklik. */ href: string; label: string; name: string; children: ReactNode };

/** Baris tabel yang bisa diklik di mana saja, dengan satu tombol yang jelas di ujung kanan. */
export function OpenRow({ href, label, name, children }: Props) {
  const router = useRouter();
  return (
    <tr
      className="open-row"
      onClick={(e) => {
        // Tombolnya bekerja sendiri; klik kanan, klik tengah, dan memilih teks tetap seperti biasa.
        if (!(e.target as Element).closest("a, button") && !window.getSelection()?.toString()) router.push(href);
      }}
    >
      {children}
      <td className="open-cell"><Link href={href} className="btn" aria-label={`${label}: ${name}`}>{label}</Link></td>
    </tr>
  );
}
