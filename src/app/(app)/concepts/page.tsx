import type { Metadata } from "next";
import { PlayOpening, Opening } from "@/components/opening";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { aiEnabled } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { getConcepts, getPeople, waitingInLibrary } from "@/lib/concept-store";
import { nowMs } from "@/lib/time";
import { yearShown } from "@/lib/year-moment";
import { Centre } from "./centre";
import { People } from "./people";

export const metadata: Metadata = { title: "Brand Concept Centre" };
export const dynamic = "force-dynamic";

export default async function ConceptsPage() {
  const user = await requireUser("viewer");
  const db = await getDb();
  const [concepts, waiting, people] = await Promise.all([getConcepts(db), waitingInLibrary(db), getPeople(db)]);
  return (
    <div>
      <Opening auto={false} year={String(yearShown(new Date(nowMs())))} line="More of who you are" />
      <PageHeader eyebrow="Brand Concept Centre" title="Everything you love" emphasis="love" description="Keep the pictures, videos, links and thoughts that make you stop scrolling. Say what you like about each one, and choose the few that should lead. Ava and the design studio read the notes on those.">
        <PlayOpening />
      </PageHeader>
      <Centre concepts={concepts} waiting={user.role === "owner" ? waiting : 0} ai={aiEnabled()} canEdit={user.role !== "viewer"}>
        <People people={people} canEdit={user.role !== "viewer"} />
      </Centre>
    </div>
  );
}
