"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { day, type AccountResult } from "@/lib/account";
import { useLang } from "@/lib/i18n";
import type { TeacherRow } from "@/lib/data";
import { useSite } from "@/lib/site-text";
import { Finished, PasswordField, Problem, SendButton, useSend } from "./AccountParts";
import { many } from "./MyAccount";
import { OpenRow } from "./OpenRow";

/** Hanya jumlah kelas. Nama kelas, nama siswa, dan nilai tidak pernah dikirim ke halaman ini. */
type Teacher = TeacherRow;

export function AdminTeachers({ teachers }: { teachers: Teacher[] }) {
  const t = useSite();
  const { lang } = useLang();
  const n = teachers.length;
  return (
    <div className="rise">
      <div className="head"><h1>{n ? t(many("admin.title", n), { n }) : t("admin.empty")}</h1></div>
      {n > 0 && (
        <table className="class-table admin-table">
          <thead><tr><th>{t("admin.teacher")}</th><th>{t("admin.classes")}</th><th>{t("admin.joined")}</th><th /></tr></thead>
          <tbody>
            {teachers.map((x) => (
              <OpenRow key={x.id} name={x.name} href={`/admin/${x.id}`} label={t("admin.open")}>
                <td><b>{x.name}</b>{!x.active && <span className="tag off">{t("admin.off")}</span>}<span className="muted small">{x.email}</span></td>
                <td className="num">{t(many("admin.count", x.classes), { n: x.classes })}</td>
                <td className="muted">{day(x.created_at, lang)}</td>
              </OpenRow>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const Who = ({ teacher }: { teacher: Teacher }) => {
  const t = useSite();
  const { lang } = useLang();
  return (
    <div className="account-who">
      <span>{teacher.email}</span>
      <span className="muted">{t(many("admin.count", teacher.classes), { n: teacher.classes })}. {t("admin.since", { date: day(teacher.created_at, lang) })}.</span>
    </div>
  );
};

export function AdminTeacher({ teacher, setActive }: { teacher: Teacher; setActive: (id: string, active: boolean) => Promise<AccountResult> }) {
  const t = useSite();
  const [active, show] = useState(teacher.active);
  const { problem, busy, run } = useSend();
  return (
    <div className="account rise">
      <div>
        <Link href="/admin" className="crumb">← {t("admin.back")}</Link>
        <h1>{teacher.name}</h1>
      </div>
      <Who teacher={teacher} />
      <div className={active ? "account-state" : "account-state off"} aria-live="polite"><b>{t(active ? "admin.on1" : "admin.off1")}</b><p>{t(active ? "admin.on2" : "admin.off2")}</p></div>
      <Problem problem={problem} />
      <form onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await setActive(teacher.id, !active); if (!r.problem) show(!active); return r; }); }}>
        <SendButton busy={busy} label={t(active ? "admin.turnOff" : "admin.turnOn")} busyLabel={t("saving")} />
      </form>
      <Link href={`/admin/${teacher.id}/delete`} className="link red account-link">{t("admin.delete")}</Link>
    </div>
  );
}

export function AdminDelete({ teacher, send }: { teacher: Teacher; send: (id: string, password: string) => Promise<AccountResult> }) {
  const t = useSite();
  const [password, setPassword] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend();
  const { name, email, classes } = teacher;
  if (done) return <Finished title={t("adminBye.done", { name })} href="/admin" label={t("admin.back")} />;
  const own = problem === "password" || problem === "wrongNow" ? problem : undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setProblem("password");
    run(() => send(teacher.id, password));
  }
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <h1>{t("adminBye.title", { name })}</h1>
      <div className="loss">
        <p>{t("bye.lead")}</p>
        <ul>
          {classes > 0 && <li>{t(many("adminBye.classes", classes), { n: classes })}</li>}
          {classes > 0 && <li>{t("adminBye.links")}</li>}
          <li>{t("bye.account", { email })}</li>
        </ul>
      </div>
      {teacher.active && <p className="muted">{t("adminBye.unsure")}</p>}
      <PasswordField label={t("account.mine")} value={password} onChange={(v) => { setPassword(v); if (own) setProblem(undefined); }} problem={own} />
      <Problem problem={own ? undefined : problem} />
      <SendButton busy={busy} left={left} label={t("bye.button")} busyLabel={t("bye.busy")} danger />
      <Link href={`/admin/${teacher.id}`} className="btn light">{t("cancel")}</Link>
    </form>
  );
}
