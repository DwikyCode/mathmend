import Link from "next/link";
import type { ReactNode } from "react";

type Props = { href: string; label: string; name: string; /** Tombol kedua yang lebih samar, di kiri tombol utama. */ more?: { href: string; label: string }; children: ReactNode };

/** Baris tabel dengan tombol di ujung kanan. Hanya tombolnya yang bisa ditekan. */
export function OpenRow({ href, label, name, more, children }: Props) {
  return (
    <tr className="open-row">
      {children}
      <td className="open-cell">
        {more && <Link href={more.href} className="btn light" aria-label={`${more.label}: ${name}`}>{more.label}</Link>}
        <Link href={href} className="btn" aria-label={`${label}: ${name}`}>{label}</Link>
      </td>
    </tr>
  );
}
