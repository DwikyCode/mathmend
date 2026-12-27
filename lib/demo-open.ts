// Membuka kelas demo dengan tahan gangguan. Tempat menyimpannya diberikan dari luar, supaya bisa diuji tanpa database.

/** Database tidak terjangkau atau tidak menjawab, jadi boleh dicoba lagi. Kesalahan lain tidak diulang. */
export class Unreachable extends Error {}

type Row = Record<string, unknown>;
export type DemoTable = "classes" | "students" | "quizzes" | "quiz_attempts";
/** Isi satu kelas demo. Semua id-nya sudah ditentukan, jadi menyimpannya dua kali tidak membuat data ganda. */
export type NewDemo = { classId: string; quizId: string; createdAt: string; room: Row; students: Row[]; quiz: Row; attempts: Row[] };

export type DemoStore = {
  /** Alamat demo pengunjung ini yang masih bisa dilanjutkan. */
  find(owner: string): Promise<string | null>;
  /** Menyimpan baris; yang sudah ada dilewati. */
  put(table: DemoTable, rows: Row[]): Promise<void>;
  /** Menyerahkan kelas yang isinya sudah lengkap kepada pemiliknya. */
  show(classId: string, owner: string): Promise<void>;
  /** Membuang kelas yang belum sempat diserahkan. */
  drop(classId: string, hidden: string): Promise<void>;
  /** Menghapus demo lama milik pengunjung ini, dan demo siapa pun yang sudah lewat batas hari. */
  clean(owner: string, before: string): Promise<void>;
};

/** Pemilik sementara. Bukan hasil hash, jadi tidak ada browser yang bisa membuka kelas yang belum lengkap. */
export const hiddenOwner = (classId: string) => `belum-lengkap:${classId}`;

/** Coba ulang satu kali, hanya kalau sambungannya yang gagal. */
export async function twice<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (e) {
    if (!(e instanceof Unreachable)) throw e;
    return work();
  }
}

type Options = {
  store: DemoStore; owner: string;
  /** Selalu mulai dari awal. */
  fresh: boolean;
  make: () => NewDemo;
  /** Dijalankan setelah pengunjung mendapat jawabannya. */
  later: (job: () => Promise<void>) => void;
};

/** Alamat kelas demo yang siap dibuka. Bersih-bersih selalu belakangan, jadi tidak menahan dan tidak menggagalkan apa pun. */
export async function openDemoClass({ store, owner, fresh, make, later }: Options): Promise<string> {
  let demo: NewDemo | undefined;
  const quietly = (job: () => Promise<void>) => later(() => job().catch((e) => console.error("Demo cleanup failed", e)));
  try {
    const path = await twice(async () => {
      const mine = fresh ? null : await store.find(owner);
      if (mine) return mine;
      // Isinya dibuat sekali saja, supaya percobaan kedua melengkapi kelas yang sama.
      const { classId, quizId, room, students, quiz, attempts } = (demo ??= make());
      await store.put("classes", [{ ...room, device_key_hash: hiddenOwner(classId) }]);
      await Promise.all([store.put("students", students), store.put("quizzes", [quiz])]);
      await store.put("quiz_attempts", attempts);
      await store.show(classId, owner);
      return `/classes/${classId}/quizzes/${quizId}`;
    });
    const made = demo;
    if (made) quietly(() => store.clean(owner, made.createdAt));
    return path;
  } catch (e) {
    const made = demo;
    if (made) quietly(() => store.drop(made.classId, hiddenOwner(made.classId)));
    throw e;
  }
}
