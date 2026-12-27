import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

it("judul soal siswa tidak memakai gaya sebaris, supaya baris berisi kotak isian tetap lebih tinggi", () => {
  const card = read("components/StudentParts.tsx").match(/<div className="sq-card">\s*<h1[^\n]*/)?.[0];
  expect(card).toBeDefined();
  expect(card).not.toContain("style=");
  expect(read("app/globals.css")).toMatch(/:is\(h1, p, \.step-line\):has\(\.box\) \{ line-height: 1\.95; \}/);
});
