"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** Baris tabel yang bisa diklik di mana saja, dengan tombol buka yang jelas di ujung kanan. */
export function OpenRow({ href, label, name, children }: { href: string; label: string; name: string; children: ReactNode }) {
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
      <td className="open-cell"><Link href={href} className="btn light" aria-label={`${label}: ${name}`}>{label}</Link></td>
    </tr>
  );
}
