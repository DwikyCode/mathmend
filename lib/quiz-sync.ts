"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startsOver } from "@/lib/stage";
import type { Answers, SaveReply, StudentNote, StudentSheet } from "@/lib/types";

export type Saved = {
  /** Kunci acak perangkat ini, supaya HP lain tidak bisa menimpa jawaban. */
  key: string;
  studentId: string | null;
  /** Dasar untuk lembar jembatan, ditentukan server. Tidak dipakai di kuis. */
  skill: string | null;
  /** Penjelasan untuk siswa ini di latihannya, dari server saat latihannya dibuka. */
  note: StudentNote | null;
  answers: Answers;
  index: number;
  left: number;
  finish: boolean;
  done: boolean;
  /** Sudah selesai sebelum namanya dipilih di sini, jadi siswa tidak baru saja mengerjakannya. */
  again: boolean;
};
/** `paused`: link ditutup sementara. Jawabannya tetap di HP dan dikirim lagi setelah link dibuka. */
export type Net = "saved" | "saving" | "offline" | "paused";
class Paused extends Error {}
export type Refused = "taken" | "closed" | "none" | "quiz" | "goneName";
export type Kind = "quiz" | "bridge";

/** Tempat menyimpan pengerjaan di HP ini. */
const storeKey = (kind: Kind, code: string) => `mm:${kind}:${code}`;

/** Pengerjaan yang tersimpan di HP ini, atau null kalau belum ada atau datanya rusak. */
export function readSaved(kind: Kind, code: string): Saved | null {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey(kind, code)) ?? "null");
    if (raw && typeof raw.key === "string" && raw.answers && typeof raw.answers === "object") return { ...fresh(), ...raw };
  } catch {
    // Data lama rusak, atau penyimpanan HP dimatikan.
  }
  return null;
}

/** Mengosongkan kuis dan lembar latihan di HP ini. Kuncinya tetap, supaya siswa yang memilih namanya lagi dikenali sebagai HP yang sama. */
export function forget(code: string) {
  try {
    for (const kind of ["quiz", "bridge"] as const) {
      const old = readSaved(kind, code);
      if (old) localStorage.setItem(storeKey(kind, code), JSON.stringify({ ...fresh(), key: old.key }));
    }
  } catch {
    // Penyimpanan HP dimatikan: tidak ada yang perlu dikosongkan.
  }
}

function fresh(): Saved {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return { key, studentId: null, skill: null, note: null, answers: {}, index: 0, left: 0, finish: false, done: false, again: false };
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
    setNet((n) => (n === "offline" || n === "paused" ? n : "saving"));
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
          if (startsOver(reply, now.current.skill)) write({ ...now.current, skill: reply.skill!, note: reply.note ?? null, index: 0, answers: {}, finish: false });
          if (reply.finished) write({ ...now.current, done: true, again: !now.current.finish });
        } else if (reply.reason === "paused") {
          throw new Paused();
        } else if (reply.reason !== "invalid" && reply.reason !== "server") {
          // Nama harus dipilih ulang; jawaban di HP tidak dihapus.
          sent.current = version.current;
          setNet("saved");
          setRefused(reply.reason === "gone" ? "goneName" : reply.reason);
          write({ ...now.current, studentId: null, skill: null, note: null, finish: false });
        } else throw new Error(reply.reason);
      }
    } catch (e) {
      setNet(e instanceof Paused ? "paused" : "offline");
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

  useEffect(() => {
    now.current = readSaved(kind, code) ?? fresh();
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
  }, [kind, code, send, retry, update, write]);

  return { state, net, refused, setRefused, update, retry };
}

/** Menanyakan apa yang menunggu siswa ini. Hasilnya null kalau internet putus. */
export async function peekNext(code: string, studentId: string): Promise<SaveReply | null> {
  const { key } = readSaved("bridge", code) ?? readSaved("quiz", code) ?? fresh();
  try {
    const res = await fetch(`/api/bridge/${code}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, key, peek: true }), signal: AbortSignal.timeout(12_000),
    });
    const reply = (await res.json()) as SaveReply;
    return reply.ok || reply.reason !== "server" ? reply : null;
  } catch {
    return null;
  }
}

/** Jeda antarpengecekan: 15 detik selama 10 menit pertama, lalu 1 menit supaya tetap ringan. */
const [SOON, LATER, SOON_CHECKS] = [15_000, 60_000, 40];

/** Mengecek sesekali apakah lembar latihan sudah dibagikan. Berhenti selama halamannya tidak terlihat. `onOpen` harus tetap sama. */
export function useSheetWait(code: string, onOpen: (sheets: StudentSheet[]) => void): Net {
  const [net, setNet] = useState<Net>("saved");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;
    let busy = false;
    let left = false;
    async function check() {
      if (busy || left || document.visibilityState === "hidden") return;
      busy = true;
      clearTimeout(timer);
      const stop = new AbortController();
      const limit = setTimeout(() => stop.abort(), 12_000);
      try {
        const res = await fetch(`/api/bridge/${code}`, { signal: stop.signal });
        const { sheets, paused } = (await res.json()) as { sheets: StudentSheet[] | null; paused?: boolean };
        if (!left) setNet(paused ? "paused" : "saved");
        if (!left && sheets) return onOpen(sheets);
      } catch {
        if (!left) setNet("offline");
      } finally {
        clearTimeout(limit);
        busy = false;
      }
      if (!left) timer = setTimeout(check, ++checks < SOON_CHECKS ? SOON : LATER);
    }
    void check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      left = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [code, onOpen]);
  return net;
}
