"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = { label: ReactNode; className?: string; children: ReactNode };

/** Menu kecil yang tertutup lagi saat guru menekan di luarnya atau menekan Esc. */
export function Menu({ label, className = "", children }: Props) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const menu = box.current;
      if (!menu?.open || (e instanceof KeyboardEvent ? e.key !== "Escape" : menu.contains(e.target as Node))) return;
      if (e instanceof KeyboardEvent && menu.contains(document.activeElement)) menu.querySelector("summary")?.focus();
      menu.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={box} className={`menu ${className}`}>
      <summary>{label}</summary>
      <div className="menu-box">{children}</div>
    </details>
  );
}
