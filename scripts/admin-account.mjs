// Aturan akun admin, terpisah dari tanya jawabnya supaya bisa diuji. Kata sandi tidak pernah dicetak.
export const looksLikeEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email);

const failed = (what, error) => new Error(`${what} (${error.code ?? error.status ?? "tidak diketahui"}).`);

/** Admin yang sudah ada, atau null. */
export async function findAdmin(db) {
  const { data, error } = await db.from("profiles").select("user_id, name").eq("role", "admin").maybeSingle();
  if (error) throw failed("Belum bisa membaca database. SQL 0003 sudah dijalankan?", error);
  if (!data) return null;
  const { data: found, error: missing } = await db.auth.admin.getUserById(data.user_id);
  if (missing) throw failed("Akun admin tidak terbaca", missing);
  return { id: data.user_id, email: found.user.email };
}

export async function createAdmin(db, { name, email, password }) {
  if (await findAdmin(db)) throw new Error("Akun admin sudah ada.");
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (error?.code === "email_exists") throw new Error("Email ini sudah dipakai akun guru. Pakai email lain untuk admin.");
  if (error) throw failed("Akun belum bisa dibuat", error);
  const { data: rows, error: refused } = await db.from("profiles").update({ role: "admin" }).eq("user_id", data.user.id).select("role");
  if (refused || rows.length !== 1) {
    // Jangan meninggalkan akun setengah jadi.
    await db.auth.admin.deleteUser(data.user.id);
    throw refused ? failed("Database menolak akun admin ini", refused) : new Error("Profil akun tidak ditemukan.");
  }
}

export async function changeAdminEmail(db, admin, email) {
  const { error } = await db.auth.admin.updateUserById(admin.id, { email, email_confirm: true });
  if (error?.code === "email_exists") throw new Error("Email ini sudah dipakai akun lain.");
  if (error) throw failed("Email belum bisa diganti", error);
}

/** Mengganti kata sandi, lalu mengeluarkan admin dari semua perangkat. `fresh` membuat koneksi baru untuk masuk. */
export async function changeAdminPassword(db, admin, password, fresh) {
  const { error } = await db.auth.admin.updateUserById(admin.id, { password });
  if (error) throw failed("Kata sandi belum bisa diganti", error);
  const { data, error: refused } = await fresh().auth.signInWithPassword({ email: admin.email, password });
  const out = data.session ? await db.auth.admin.signOut(data.session.access_token, "global") : { error: refused };
  if (out.error) throw failed("Kata sandi sudah diganti, tetapi perangkat lain belum dikeluarkan. Jalankan sekali lagi", out.error);
}
