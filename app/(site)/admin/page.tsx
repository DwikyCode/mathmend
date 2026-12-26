import { AdminTeachers } from "@/components/Admin";
import { Shell } from "@/components/Shell";
import { listTeachers } from "@/lib/data";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("nav.teachers");

export default async function Page() {
  return <Shell><main className="panel"><AdminTeachers teachers={await listTeachers()} /></main></Shell>;
}
