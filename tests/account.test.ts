import { describe, expect, it } from "vitest";
import { clock, looksLikeEmail } from "@/lib/account";

describe("isian akun", () => {
  it.each(["ani@gmail.com", "ani.lestari+7a@smp1.sch.id"])("%s diterima", (email) => expect(looksLikeEmail(email)).toBe(true));
  it.each(["", "ani", "ani@gmail", "ani@gmail.", "ani lestari@gmail.com", "ani@@gmail.com"])("“%s” ditolak", (email) => expect(looksLikeEmail(email)).toBe(false));
  it("hitung mundur di tombol", () => expect([900, 60, 58, 5].map(clock)).toEqual(["15:00", "1:00", "0:58", "0:05"]));
});
