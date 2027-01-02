import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { competitors, reports } from "@/db/schema";
import { Empty, PageHeader, PLATFORM_LABEL } from "@/components/ui";
import { formatBrisbane } from "@/lib/scheduling";
import { aiEnabled } from "@/lib/ai/client";
import { addCompetitor, removeCompetitor, runCompetitorsNow } from "../actions";

type CR = {
  summary: string;
  competitors: { name: string; topicsPublishing: string[]; mostEngagingContent: { description: string; url: string }[]; campaignFormats: string[] }[];
  emergingThemes: string[];
  audienceConversations: string[];
  contentGaps: string[];
  industryTrends: string[];
  opportunitiesForSbf: string[];
};

function L({ title, items }: { title: string; items: string[] }) {
  return items?.length ? (
    <div>
      <p className="label mb-1 text-deepred">{title}</p>
      <ul className="list-inside list-disc text-[15px]">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  ) : null;
}

export default async function CompetitorsPage({ searchParams }: { searchParams: Promise<{ report?: string }> }) {
  const { report: reportId } = await searchParams;
  const db = await getDb();
  const list = await db.select().from(competitors).orderBy(competitors.name);
  const all = await db.select().from(reports).where(eq(reports.kind, "competitor")).orderBy(desc(reports.createdAt)).limit(10);
  const current = reportId ? all.find((r) => r.id === reportId) : all[0];
  const d = current?.data as CR | undefined;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Competitor intelligence" title="Know the room. Take a different seat." emphasis="different seat">
        <form action={runCompetitorsNow}>
          <button className="btn btn-primary">Run this week&apos;s review</button>
        </form>
      </PageHeader>
      <p className="text-[15px]">Public information only. The aim is gaps and a distinctive SBF position, never copying. A review runs only when you press the button, because each one uses AI credit. For what women watch most on six continents, see <Link href="/resonates">What resonates</Link>.</p>

      <section className="space-y-10">
        <div className="space-y-4">
          <h2 className="text-2xl">{current ? `Report: ${current.periodStart} to ${current.periodEnd}` : <>Weekly <em>report</em></>}</h2>
          {!d ? (
            <Empty compact title="No report yet" action={aiEnabled() ? undefined : { href: "/settings", label: "Add your API key in Settings" }}>
              <span>It appears here after you run a review.</span>
            </Empty>
          ) : (
            <>
              <div className="card">
                <p>{d.summary}</p>
              </div>
              <div className="card-tint grid gap-4 md:grid-cols-2">
                <L title="Opportunities for SBF" items={d.opportunitiesForSbf} />
                <L title="Content gaps" items={d.contentGaps} />
                <L title="Emerging themes" items={d.emergingThemes} />
                <L title="Industry trends" items={d.industryTrends} />
                <L title="Audience conversations" items={d.audienceConversations} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
              {d.competitors.map((c) => (
                <div key={c.name} className="card space-y-3">
                  <h3>{c.name}</h3>
                  <L title="Publishing" items={c.topicsPublishing} />
                  <L title="Campaign formats" items={c.campaignFormats} />
                  {c.mostEngagingContent.length > 0 && (
                    <div>
                      <p className="label mb-1 text-deepred">Most engaging (visible publicly)</p>
                      <ul className="list-inside list-disc text-[15px]">
                        {c.mostEngagingContent.map((m) => (
                          <li key={m.url}>
                            <a href={m.url} target="_blank" rel="noreferrer">
                              {m.description}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
              </div>
            </>
          )}
          {all.length > 1 && (
            <p className="text-[15px]">
              Earlier reports:{" "}
              {all.map((r) => (
                <a key={r.id} href={`/competitors?report=${r.id}`} className="mr-3">
                  {formatBrisbane(r.createdAt)}
                </a>
              ))}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl">Who we <em>learn from</em></h2>
          <details className="rounded-[22px] bg-shell p-5 text-[14.5px]">
            <summary className="cursor-pointer font-bold text-ink">Follow them from both accounts</summary>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>Open each Instagram link as simply_being_female and press Follow.</li>
              <li>On Facebook, press your profile picture and switch to Simply Being Female first, or your personal profile follows them instead. Then follow each Page.</li>
              <li>Meta doesn&apos;t copy who you follow across, so add new ones to both on the same day.</li>
              <li>Leave a real comment early on their posts, and answer other women there. Never write &ldquo;follow us&rdquo;.</li>
            </ol>
          </details>
          {list.length === 0 && <p className="text-[15px]">No competitors yet. Add the publications and accounts you want monitored.</p>}
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => (
              <li key={c.id} className="card flex h-full items-start justify-between gap-2 py-3">
                <div className="min-w-0 text-[15px]">
                  <p className="font-bold text-ink">{c.name}</p>
                  {c.url && (
                    <a href={c.url} target="_blank" rel="noreferrer" className="break-all">
                      {c.url}
                    </a>
                  )}
                  {c.notes && <p className="mt-1">{c.notes}</p>}
                  <p className="mt-1 flex flex-wrap gap-x-4">
                    {Object.entries(c.handles).map(([k, v]) =>
                      k === "instagram" || k === "facebook" ? (
                        <a key={k} href={`https://www.${k}.com/${encodeURIComponent(v.replace(/^@/, ""))}/`} target="_blank" rel="noreferrer" className="font-bold">
                          {PLATFORM_LABEL[k]}
                        </a>
                      ) : (
                        <span key={k}>
                          {k}: {v}
                        </span>
                      ),
                    )}
                  </p>
                </div>
                <form action={removeCompetitor}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="btn btn-sm">Remove</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={addCompetitor} className="card">
            <p className="label mb-3 text-deepred">Add a competitor</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <input name="name" required className="input" placeholder="Name" aria-label="Name" />
            <input name="url" type="url" className="input" placeholder="Website" aria-label="Website" />
            <input name="instagram" className="input" placeholder="Instagram handle" aria-label="Instagram" />
            <input name="tiktok" className="input" placeholder="TikTok handle" aria-label="TikTok" />
            <input name="notes" className="input" placeholder="Notes" aria-label="Notes" />
            </div>
            <button className="btn btn-sm mt-3">Add</button>
          </form>
        </div>
      </section>
    </div>
  );
}
