"use client";

import { useSite } from "@/lib/site-text";
import { Finished } from "./AccountParts";

export function AccountDeleted() {
  const t = useSite();
  return <Finished title={t("bye.done")} text={t("bye.doneText")} href="/" label={t("bye.home")} />;
}
