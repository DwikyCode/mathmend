"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Answers, SaveReply } from "@/lib/types";

export type Saved = {
  /** Kunci acak perangkat ini, supaya HP lain tidak bisa menimpa jawaban. */
  key: string;
  studentId: string | null;
  /** Dasar untuk lembar jembatan, ditentukan server. Tidak dipakai di kuis. */
  skill: string | null;
  answers: Answers;
  index: number;
  left: number;
  finish: boolean;
  done: boolean;
};
export type Net = "saved" | "saving" | "offline";
export type Refused = "taken" | "closed" | "none" | "goneName";
export type Kind = "quiz" | "bridge";

/** Tempat menyimpan pengerjaan di HP ini. */
export const storeKey = (kind: Kind, code: string) => `mm:${kind}:${code}`;

function fresh(): Saved {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return { key, studentId: null, skill: null, answers: {}, index: 0, left: 0, finish: false, done: false };
}

/** Menyimpan jawaban di HP lebih dulu, lalu mengirimnya ke server dan mencoba lagi jika koneksi putus. */
export function useSync(kind: Kind, code: string) {
  const store = storeKey(kind, code);
  const [state, setState] = useState<Saved | null>(null);
  const [net, setNet] = useState<Net>("saved");
  const [refused, setRefused] = useState<Refused | null>(null);
  const now = useRef<Saved | null>(null);
  const version = useRef(0);
  const sent = useRef(0);
  const busy = useRef(false);
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const write = useCallback((next: Saved) => {
    now.current = next;
    setState(next);
    try {
      localStorage.setItem(store, JSON.stringify(next));
    } catch {
      // Penyimpanan HP penuh atau dimatikan: jawaban tetap ada selama halaman terbuka.
    }
  }, [store]);

  const send = useCallback(async () => {
    const s = now.current;
    if (!s?.studentId || s.done || busy.current || sent.current === version.current) return;
    busy.current = true;
    const v = version.current;
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), 12_000);
    let wait = 0;
    setNet((n) => (n === "offline" ? n : "saving"));
    try {
      const res = await fetch(`/api/${kind}/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: s.studentId, key: s.key, skill: s.skill ?? undefined, answers: s.answers, left: s.left, finish: s.finish }),
        signal: stop.signal,
      });
      const reply = (await res.json()) as SaveReply;
      tries.current = 0;
      if (now.current?.studentId === s.studentId) {
        if (reply.ok) {
          sent.current = v;
          setNet("saved");
          // Lembar baru dari server: mulai dari bagian pertama.
          if (reply.skill && reply.skill !== now.current.skill) write({ ...now.current, skill: reply.skill, index: 0, answers: {}, finish: false });
          if (reply.finished) write({ ...now.current, done: true });
        } else if (reply.reason === "taken" || reply.reason === "closed" || reply.reason === "none" || reply.reason === "gone") {
          // Nama harus dipilih ulang; jawaban di HP tidak dihapus.
          sent.current = version.current;
          setNet("saved");
          setRefused(reply.reason === "gone" ? "goneName" : reply.reason);
          write({ ...now.current, studentId: null, skill: null, finish: false });
        } else throw new Error(reply.reason);
      }
    } catch {
      setNet("offline");
      wait = Math.min(20_000, 2_000 * 2 ** tries.current++);
    } finally {
      clearTimeout(limit);
      busy.current = false;
    }
    if (sent.current !== version.current) {
      clearTimeout(timer.current);
      timer.current = setTimeout(send, wait);
    }
  }, [kind, code, write]);

  const update = useCallback((change: Partial<Saved>, delay = 600) => {
    if (!now.current) return;
    write({ ...now.current, ...change });
    version.current++;
    clearTimeout(timer.current);
    timer.current = setTimeout(send, delay);
  }, [send, write]);

  const retry = useCallback(() => {
    tries.current = 0;
    clearTimeout(timer.current);
    void send();
  }, [send]);

  const restart = useCallback(() => {
    version.current = sent.current = 0;
    setRefused(null);
    write(fresh());
  }, [write]);

  useEffect(() => {
    let saved: Saved | null = null;
    try {
      const raw = JSON.parse(localStorage.getItem(store) ?? "null");
      if (raw && typeof raw.key === "string" && raw.answers && typeof raw.answers === "object") saved = { ...fresh(), ...raw };
    } catch {
      // Data lama rusak: mulai dari awal.
    }
    now.current = saved ?? fresh();
    setState(now.current);
    if (now.current.studentId && !now.current.done) {
      // Memuat ulang halaman tidak dihitung keluar; membuka lagi dari tempat lain dihitung.
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (kind === "quiz" && !now.current.finish && nav?.type !== "reload") write({ ...now.current, left: now.current.left + 1 });
      version.current++;
      void send();
    }
    let unloading = false;
    const unload = () => { unloading = true; };
    const show = () => { unloading = false; };
    const leave = () => {
      const s = now.current;
      if (kind === "quiz" && document.visibilityState === "hidden" && !unloading && s?.studentId && !s.finish) update({ left: s.left + 1 }, 0);
    };
    window.addEventListener("online", retry);
    window.addEventListener("pagehide", unload);
    window.addEventListener("pageshow", show);
    document.addEventListener("visibilitychange", leave);
    return () => {
      window.removeEventListener("online", retry);
      window.removeEventListener("pagehide", unload);
      window.removeEventListener("pageshow", show);
      document.removeEventListener("visibilitychange", leave);
      clearTimeout(timer.current);
    };
  }, [kind, store, send, retry, update, write]);

  return { state, net, refused, setRefused, update, retry, restart };
}
