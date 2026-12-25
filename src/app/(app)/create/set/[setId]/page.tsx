import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { DESIGN_FORMATS } from "@/lib/design/render";
import { bestTimes, latestDesigns, setPosts } from "@/lib/design/sets";
import { SIZE_OPTIONS, sizeName } from "@/lib/design/presets";
import { formatBrisbane } from "@/lib/scheduling";
import { PLATFORM_LABEL, StatusPill } from "@/components/ui";
import { pickTimeAction, resizeAction, scheduleSetAction, sendSetAction } from "../../actions";

export const dynamic = "force-dynamic";

const panel = "rounded-[24px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.24)]";
const SENDABLE = ["saved", "revision_requested", "denied"];

export default async function SetPage({ params }: { params: Promise<{ setId: string }> }) {
  await requireUser("editor");
  const { setId } = await params;
  const db = await getDb();
  const rows = await setPosts(db, setId);
  if (!rows.length) notFound();
  const latest = await latestDesigns(db, rows.map((p) => p.id));
  const times = await Promise.all(rows.map((p) => (["scheduled", "published"].includes(p.status) ? Promise.resolve([]) : bestTimes(db, { platform: p.platform, category: p.category, postId: p.id, n: 3 }))));
  const first = rows[0];
  const idea = first.designConcept?.replace(/^Made in the design studio from:\s*/, "") ?? first.hook;
  const sendable = rows.filter((p) => SENDABLE.includes(p.status));
  const approved = rows.filter((p) => p.status === "approved_for_publishing").length;
  const firstDesign = latest.get(first.id);
  const have = new Set(rows.map((p) => `${p.platform}:${latest.get(p.id)?.format}`));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="label text-deepred">Post set · {rows.length} sizes</p>
          <h1 className="mt-2 text-[2.2rem] font-medium leading-tight text-ink sm:text-[2.8rem]">
            One idea, <em className="text-deepred">every platform</em>.
          </h1>
          <p className="mt-2 text-[15px]">“{idea}”</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/create" className="btn btn-sm">
            New idea
          </Link>
          <Link href="/library" className="btn btn-sm">
            Library
          </Link>
        </div>
      </header>

      <form action={sendSetAction.bind(null, setId)} id="send-set">
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((p, i) => {
            const d = latest.get(p.id);
            const canSend = SENDABLE.includes(p.status);
            return (
              <li key={p.id} className={`${panel} flex flex-col p-4`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[14px] font-bold text-ink">
                    {canSend && <input type="checkbox" name="posts" value={p.id} defaultChecked className="h-5 w-5 accent-deepred" />}
                    {PLATFORM_LABEL[p.platform] ?? p.platform}
                    <span className="font-normal text-charcoal">{d ? DESIGN_FORMATS[d.format]?.label : p.format}</span>
                  </label>
                  {p.status === "saved" ? <span className="pill">Draft</span> : <StatusPill status={p.status} />}
                </div>
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-[16px] bg-hot/3 p-3">
                  {d ? (
                    <span className="block max-h-full overflow-hidden rounded-[8px]" style={{ aspectRatio: `${d.width} / ${d.height}`, height: d.height >= d.width ? "100%" : undefined, width: d.width > d.height ? "100%" : undefined }}>
                      {d.svg ? (
                        <span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: d.svg }} />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/designs/${d.id}/image`} alt={p.altText ?? ""} className="h-full w-full object-contain" loading={i > 2 ? "lazy" : undefined} />
                      )}
                    </span>
                  ) : (
                    <span className="text-[13px]">No design yet</span>
                  )}
                </div>
                <p className="mt-3 line-clamp-2 text-[14.5px] font-bold leading-snug text-ink">{p.hook}</p>
                <p className="mt-1 line-clamp-3 text-[13px]">{p.caption}</p>
                {p.brandIssues.some((x) => x.severity === "block") && <p className="mt-2 text-[12.5px] font-bold text-signal">Brand note to fix before approval.</p>}

                <div className="mt-4 border-t border-[rgb(188_0_7/0.24)] pt-3">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-charcoal">{p.status === "scheduled" ? "Goes out" : p.status === "published" ? "Published" : "Best times"}</p>
                  {p.status === "scheduled" || p.status === "published" ? (
                    <p className="mt-1 text-[14px] font-semibold text-ink">{formatBrisbane(p.publishedAt ?? p.scheduledAt)}</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {times[i].map((t, k) => {
                        const on = p.scheduledAt && Math.abs(p.scheduledAt.getTime() - t.at.getTime()) < 60_000;
                        return (
                          <button
                            key={k}
                            formAction={pickTimeAction.bind(null, p.id, t.at.toISOString())}
                            title={t.reason}
                            aria-pressed={Boolean(on)}
                            className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${on ? "bg-deepred text-white" : "bg-hot/5 text-ink ring-1 ring-inset ring-[rgb(188_0_7/0.24)] hover:ring-deepred"}`}
                          >
                            {k === 0 && "★ "}
                            {formatBrisbane(t.at)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {times[i][0] && !["scheduled", "published"].includes(p.status) && <p className="mt-2 text-[11.5px] leading-snug text-charcoal">★ {times[i][0].reason}</p>}
                </div>

                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {d?.params && (
                    <Link href={`/create/${d.id}`} className="btn btn-sm">
                      Edit
                    </Link>
                  )}
                  {d?.params && (
                    <Link href={`/create?mode=restyle&design=${d.id}`} className="btn btn-sm">
                      Restyle
                    </Link>
                  )}
                  {!d?.params && (
                    <Link href={`/content?tab=saved#${p.id}`} className="btn btn-sm">
                      Write the caption
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </form>

      {/* Action bar: send the whole set at once, then schedule the approved ones at their best times. */}
      <div className="z-20 flex sm:sticky sm:bottom-3 flex-wrap items-center justify-between gap-3 rounded-[22px] bg-white/95 p-3 ring-1 ring-inset ring-[rgb(188_0_7/0.24)] backdrop-blur sm:px-5">
        <p className="text-[13.5px] text-ink">
          {sendable.length ? `${sendable.length} ready to send for approval.` : "Nothing waiting to send."} {approved ? `${approved} approved and ready to schedule.` : "Posts schedule once their copy and design are approved."}
        </p>
        <div className="flex flex-wrap gap-2">
          <form action={scheduleSetAction.bind(null, setId)}>
            <button className="btn btn-sm" disabled={!approved}>
              Schedule approved at best times
            </button>
          </form>
          <button form="send-set" className="btn btn-primary btn-sm" disabled={!sendable.length}>
            Send ticked for approval
          </button>
        </div>
      </div>

      {firstDesign?.params && (
        <form action={resizeAction} className={`${panel} p-5`}>
          <input type="hidden" name="designId" value={firstDesign.id} />
          <p className="label text-deepred">Add more sizes</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SIZE_OPTIONS.filter((s) => !have.has(`${s.platform}:${s.format}`)).map((s) => (
              <label key={s.key} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-hot/3 px-3 py-1.5 text-[12.5px] font-semibold text-ink ring-1 ring-inset ring-[rgb(59_42_48/0.24)] has-[:checked]:bg-deepred has-[:checked]:text-white">
                <input type="checkbox" name="sizes" value={s.key} className="sr-only" />
                {sizeName(s)} <span className="font-normal opacity-80">{s.ratio}</span>
              </label>
            ))}
          </div>
          <button className="btn btn-sm mt-4">Add to this set</button>
        </form>
      )}
    </div>
  );
}
