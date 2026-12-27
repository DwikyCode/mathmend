import { afterEach, describe, expect, it, vi } from "vitest";
import { hiddenOwner, openDemoClass, Unreachable, type DemoStore, type DemoTable, type NewDemo } from "@/lib/demo-open";

type Row = Record<string, unknown>;
const KEY: Record<DemoTable, string[]> = { classes: ["id"], students: ["id"], quizzes: ["id"], quiz_attempts: ["quiz_id", "student_id"] };

/** Database tiruan. `fail` berisi panggilan ke berapa yang gagal; `late` berarti datanya sempat tersimpan sebelum sambungannya putus. */
function fake({ fail = [], late = false, error = () => new Unreachable("putus") }: { fail?: number[]; late?: boolean; error?: () => Error } = {}) {
  const data: Record<DemoTable, Row[]> = { classes: [], students: [], quizzes: [], quiz_attempts: [] };
  let calls = 0;
  async function run<T>(work: () => T): Promise<T> {
    const bad = fail.includes(++calls);
    if (bad && !late) throw error();
    const value = work();
    if (bad) throw error();
    return value;
  }
  const store: DemoStore = {
    find: (owner) => run(() => {
      const room = data.classes.filter((c) => c.device_key_hash === owner).at(-1);
      return room ? `/classes/${room.id}/quizzes/${data.quizzes.find((q) => q.class_id === room.id)!.id}` : null;
    }),
    put: (table, rows) => run(() => {
      for (const row of rows) if (!data[table].some((r) => KEY[table].every((k) => r[k] === row[k]))) data[table].push({ ...row });
    }),
    show: (id, owner) => run(() => { data.classes.find((c) => c.id === id)!.device_key_hash = owner; }),
    drop: (id, hidden) => run(() => { data.classes = data.classes.filter((c) => c.id !== id || c.device_key_hash !== hidden); }),
    clean: (owner, before) => run(() => { data.classes = data.classes.filter((c) => c.device_key_hash !== owner || String(c.created_at) >= before); }),
  };
  return { data, store, calls: () => calls };
}

let made = 0;
const make = (): NewDemo => {
  const n = ++made;
  const createdAt = new Date(Date.UTC(2026, 11, 27, 0, 0, n)).toISOString();
  return {
    classId: `c${n}`, quizId: `q${n}`, createdAt, room: { id: `c${n}`, created_at: createdAt },
    students: ["a", "b", "c"].map((s) => ({ id: `${s}${n}`, class_id: `c${n}` })), quiz: { id: `q${n}`, class_id: `c${n}` },
    attempts: ["a", "b"].map((s) => ({ quiz_id: `q${n}`, student_id: `${s}${n}` })),
  };
};
/** Seperti di server: pekerjaan belakangan baru dijalankan setelah pengunjung mendapat jawabannya. */
function open(store: DemoStore, fresh = false) {
  const jobs: (() => Promise<void>)[] = [];
  return { path: openDemoClass({ store, owner: "guru", fresh, make, later: (job) => void jobs.push(job) }), finish: async () => { for (const job of jobs) await job(); } };
}
const sizes = (data: Record<DemoTable, Row[]>) => Object.values(data).map((rows) => rows.length);
const visible = (data: Record<DemoTable, Row[]>) => data.classes.filter((c) => c.device_key_hash === "guru");
/** find, kelas, siswa, kuis, pengerjaan, serahkan. */
const STEPS = [1, 2, 3, 4, 5, 6];

afterEach(() => vi.restoreAllMocks());

describe("membuka kelas demo", () => {
  it.each(STEPS.flatMap((n) => [[n, false], [n, true]] as const))("gagal sekali di permintaan ke-%i (sempat tersimpan: %s): tetap terbuka, tanpa data ganda", async (n, late) => {
    const { data, store } = fake({ fail: [n], late });
    const { path, finish } = open(store);
    expect(await path).toBe(`/classes/${visible(data)[0].id}/quizzes/${data.quizzes[0].id}`);
    await finish();
    expect(sizes(data)).toEqual([1, 3, 1, 2]);
    expect(visible(data)).toHaveLength(1);
  });

  it.each([[1, 2], [2, 4], [6, 12]])("gagal dua kali (permintaan ke-%i dan ke-%i): memberi tahu, dan tidak ada kelas setengah jadi yang bisa dibuka", async (a, b) => {
    const { data, store, calls } = fake({ fail: [a, b] });
    const { path, finish } = open(store);
    await expect(path).rejects.toBeInstanceOf(Unreachable);
    expect(calls()).toBeLessThanOrEqual(12);
    expect(visible(data)).toHaveLength(0);
    await finish();
    expect(data.classes).toHaveLength(0);
    // Ditekan lagi setelah internet kembali: demo yang utuh.
    const again = open(store);
    expect(await again.path).toMatch(/^\/classes\/c/);
    expect(visible(data)).toHaveLength(1);
  });

  it("kelas yang gagal dan tidak sempat dibuang tetap tersembunyi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { data, store } = fake({ fail: [5, 10, 11] });
    const { path, finish } = open(store);
    await expect(path).rejects.toBeInstanceOf(Unreachable);
    await finish();
    expect(data.classes.map((c) => c.device_key_hash)).toEqual([hiddenOwner(String(data.classes[0].id))]);
    expect(await store.find("guru")).toBeNull();
  });

  it("kesalahan selain sambungan tidak dicoba ulang", async () => {
    const { store, calls } = fake({ fail: [2], error: () => new Error("ditolak") });
    await expect(open(store).path).rejects.toThrow("ditolak");
    expect(calls()).toBe(2);
  });

  it("demo lama dihapus belakangan, dan kegagalannya tidak menggagalkan demo baru", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { data, store } = fake();
    const first = await open(store).path;
    const second = open(store, true);
    expect(await second.path).not.toBe(first);
    expect(visible(data)).toHaveLength(2);
    // Yang terbuka selalu demo terbaru, walaupun yang lama belum terhapus.
    expect(await store.find("guru")).toBe(await second.path);
    const broken = { ...store, clean: async () => { throw new Error("gagal menghapus"); } };
    const third = open(broken, true);
    expect(await third.path).toMatch(/^\/classes\/c/);
    await expect(third.finish()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
    await second.finish();
    expect(visible(data).map((c) => c.id)).not.toContain(first.split("/")[2]);
  });

  it("penghapusan yang macet tidak menahan demo baru", async () => {
    const { store } = fake();
    const stuck = { ...store, clean: () => new Promise<void>(() => {}) };
    const path = openDemoClass({ store: stuck, owner: "guru", fresh: true, make, later: (job) => void job() });
    expect(await path).toMatch(/^\/classes\/c/);
  });

  it("dua tab yang membuka demo bersamaan tidak saling menghapus yang terbaru", async () => {
    const { data, store } = fake();
    const [a, b] = [open(store, true), open(store, true)];
    const newest = (await Promise.all([a.path, b.path])).map((p) => p.split("/")[2]).sort((x, y) => Number(x.slice(1)) - Number(y.slice(1)))[1];
    await b.finish();
    await a.finish();
    expect(visible(data).map((c) => c.id)).toEqual([newest]);
  });

  it("demo yang masih berjalan dilanjutkan tanpa membuat yang baru", async () => {
    const { data, store } = fake();
    const first = await open(store).path;
    expect(await open(store).path).toBe(first);
    expect(data.classes).toHaveLength(1);
  });
});
