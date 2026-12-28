import { Chevron } from "@/components/chevron";
import Link from "next/link";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { dataSources, type DataSource, type SourceStatus } from "@/lib/data-sources";
import { getSetting } from "@/lib/system";
import { formatBrisbane } from "@/lib/scheduling";
import { clearTestDataAction, loadTestDataAction, syncNowAction } from "./actions";

export const dynamic = "force-dynamic";

const STATUS: Record<SourceStatus, { label: string; cls: string }> = {
  live: { label: "✓ Live", cls: "bg-ink text-white" },
  ready: { label: "Keys saved", cls: "bg-peach text-ink" },
  "needs-connection": { label: "Not connected", cls: "bg-shell text-charcoal" },
  "needs-keys": { label: "Not set up", cls: "bg-shell text-charcoal" },
  "not-available": { label: "No API", cls: "bg-shell text-charcoal" },
};

const panel = "rounded-[24px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.2)]";

function Card({ s }: { s: DataSource }) {
  const st = STATUS[s.status];
  return (
    <li className={`${panel} flex flex-col p-5`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[1.35rem] font-medium leading-tight text-ink">{s.name}</h3>
        <span className={`shrink-0 rounded-[8px] px-2.5 py-0.5 text-[12px] font-bold ${st.cls}`}>{st.label}</span>
      </div>
      <ul className="mt-3 space-y-1 text-[13.5px]">
        {s.provides.map((p) => (
          <li key={p} className="flex gap-2">
            <span aria-hidden className="text-deepred">
              ✦
            </span>
            {p}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-charcoal">{s.detail}</p>
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
        {s.status !== "live" && s.status !== "not-available" && (
          <Link href={s.setupHref} className="btn btn-sm">
            {s.status === "needs-connection" ? "Connect" : "Add keys"}
          </Link>
        )}
        {s.docs && (
          <a href={s.docs} target="_blank" rel="noreferrer" className="text-[12.5px] font-bold">
            API docs <Chevron newTab />
          </a>
        )}
        {s.lastSync && <span className="ml-auto text-[12px] text-charcoal">{s.status === "live" ? "Synced" : "Last tried"} {formatBrisbane(new Date(s.lastSync))}</span>}
      </div>
    </li>
  );
}

export default async function PluginsPage() {
  const me = await requireUser("viewer");
  const db = await getDb();
  const [sources, syncedAt] = await Promise.all([dataSources(db), getSetting(db, "analyticsSyncedAt")]);
  const groups = ["Organic social", "Paid advertising", "Website and email"] as const;
  const live = sources.filter((s) => s.status === "live").length;

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="label text-deepred">Plug-ins</p>
          <h1 className="mt-2 text-[2.4rem] font-medium leading-tight text-ink sm:text-[3rem]">
            Plug in your <em className="text-deepred">numbers</em>
          </h1>
          <p className="mt-2 text-[15px]">
            Everything the Analytics page shows comes from these sources, through each network&apos;s official API. Connect one and its numbers start flowing in on the next sync. Nothing is estimated or made up.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={syncNowAction}>
            <button className="btn btn-primary">Sync everything now</button>
          </form>
          <Link href="/analytics" className="btn">
            Open analytics <Chevron />
          </Link>
        </div>
      </header>

      <div className={`${panel} grid gap-4 p-5 sm:grid-cols-3`}>
        <div>
          <p className="text-[12.5px] font-semibold text-charcoal">Sources live</p>
          <p className="font-serif text-[2.4rem] font-medium leading-none text-ink lining-nums">
            {live} <span className="text-[1.2rem] text-charcoal">of {sources.length}</span>
          </p>
        </div>
        <div>
          <p className="text-[12.5px] font-semibold text-charcoal">Last full sync</p>
          <p className="mt-1 text-[16px] font-semibold text-ink">{syncedAt ? formatBrisbane(new Date(syncedAt)) : "Not yet"}</p>
        </div>
        <div>
          <p className="text-[12.5px] font-semibold text-charcoal">How fresh</p>
          <p className="mt-1 text-[14px] text-ink">Syncs every 30 minutes. Networks publish figures with a delay: Meta within a few hours, ads results up to a day.</p>
        </div>
      </div>

      {groups.map((g) => (
        <section key={g} aria-labelledby={`g-${g}`}>
          <h2 id={`g-${g}`} className="mb-4 text-[1.9rem] font-medium text-ink">
            {g}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sources
              .filter((s) => s.group === g)
              .map((s) => (
                <Card key={s.key} s={s} />
              ))}
          </ul>
        </section>
      ))}

      <section className={`${panel} p-6`} aria-labelledby="track">
        <h2 id="track" className="text-[1.7rem] font-medium text-ink">
          What a social media advisor <em className="text-deepred">tracks</em>
        </h2>
        <div className="mt-4 grid gap-6 text-[14px] md:grid-cols-2 xl:grid-cols-3">
          {[
            ["Audience", ["Followers, net new followers, growth rate", "Who they are: age, gender, top cities and countries", "When they're online"]],
            ["Reach and attention", ["Reach and impressions (views)", "Profile visits and website taps", "Video views, watch time, completion rate"]],
            ["Engagement", ["Likes, comments, shares, saves", "Engagement rate by reach", "Share and save rates (what algorithms reward most)"]],
            ["Community", ["Comments and messages to answer", "Sentiment: positive, neutral, negative", "Response rate and time"]],
            ["Paid advertising", ["Spend, CPM, CPC, CTR, frequency", "Results, cost per result, cost per lead", "Conversion value and ROAS"]],
            ["Business results", ["Visits from social, engaged sessions", "Sign-ups, RSVPs, purchases (key events)", "Conversion rate from social"]],
          ].map(([title, items]) => (
            <div key={title as string}>
              <p className="label text-deepred">{title as string}</p>
              <ul className="mt-2 space-y-1">
                {(items as string[]).map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {me.role === "owner" && (
        <section className={`${panel} flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div className="max-w-2xl">
            <p className="font-bold text-ink">Preview the dashboard with test data</p>
            <p className="text-[13.5px]">Fills paid ads, website and audience sections with sample numbers labelled “test data”, so you can see the dashboard before the real accounts are plugged in. Clear it any time.</p>
          </div>
          <div className="flex gap-2">
            <form action={loadTestDataAction}>
              <button className="btn btn-sm">Load test data</button>
            </form>
            <form action={clearTestDataAction}>
              <button className="btn btn-sm">Clear test data</button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
