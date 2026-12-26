import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { ask, Cancelled } from "../scripts/ask.mjs";

type Pair = { input: NodeJS.ReadStream & { fd: 0 }; output: NodeJS.WriteStream & { fd: 1 } };

/** Terminal tiruan: mencatat semua yang ditampilkan. */
function terminal() {
  const raw: boolean[] = [];
  const input = Object.assign(new EventEmitter(), {
    isRaw: false, setRawMode: (on: boolean) => { raw.push(on); }, setEncoding() {}, resume() {}, pause() {}, unshift() {},
  });
  let shown = "";
  return { input, raw, output: { write: (s: string) => { shown += s; } }, shown: () => shown };
}

describe("tanya jawab create:admin", () => {
  it("kata sandi tidak pernah tampil, juga tidak sebagai bintang", async () => {
    const t = terminal();
    const answer = ask("Kata sandi: ", { hidden: true, ...(t as never as Pair) });
    for (const key of ["r", "a", "h", "x", "\u007f", "asia", "\r"]) t.input.emit("data", key);
    expect(await answer).toBe("rahasia");
    expect(t.shown()).toBe("Kata sandi: \n");
    expect(t.raw).toEqual([true, false]);
  });
  it("email terlihat saat diketik", async () => {
    const t = terminal();
    const answer = ask("Email: ", { ...(t as never as Pair) });
    t.input.emit("data", "ani@contoh.test");
    t.input.emit("data", "\r");
    expect(await answer).toBe("ani@contoh.test");
    expect(t.shown()).toContain("ani@contoh.test");
  });
  it("Ctrl+C membatalkan dan mengembalikan terminal", async () => {
    const t = terminal();
    const answer = ask("Kata sandi: ", { hidden: true, ...(t as never as Pair) });
    t.input.emit("data", "ra\u0003");
    await expect(answer).rejects.toBeInstanceOf(Cancelled);
    expect(t.raw).toEqual([true, false]);
  });
});
