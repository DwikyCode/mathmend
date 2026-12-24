"use client";

import { Notice } from "@/components/Notice";

export default function ErrorPage() {
  return <Notice kind="error" retry={() => window.location.reload()} />;
}
