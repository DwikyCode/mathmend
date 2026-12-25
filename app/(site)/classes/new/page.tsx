import { AppShell } from "@/components/AppShell";
import { NewClass } from "@/components/NewClass";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("new.title");

export default function Page() {
  return <AppShell><main className="panel"><NewClass /></main></AppShell>;
}
