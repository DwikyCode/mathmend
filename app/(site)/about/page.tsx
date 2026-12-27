import { About } from "@/components/About";
import { Shell } from "@/components/Shell";
import references from "@/content/references.json";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("about.title");

export default function Page() {
  return <Shell><main className="panel"><About book={references.book} /></main></Shell>;
}
