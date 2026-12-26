import { AccountDeleted } from "@/components/AccountDeleted";
import { Shell } from "@/components/Shell";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("bye.done");

export default async function Page() {
  return <Shell><main className="panel"><AccountDeleted /></main></Shell>;
}
