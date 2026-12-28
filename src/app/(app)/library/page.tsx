import { Chevron } from "@/components/chevron";
import Link from "next/link";
import { and, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { designs, posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { DESIGN_FORMATS } from "@/lib/design/render";
import { SIZE_OPTIONS, sizeName } from "@/lib/design/presets";
import { canvaStatus, listCanvaDesigns, type CanvaListItem } from "@/lib/canva";
import { formatBrisbane } from "@/lib/scheduling";
import { PLATFORM_LABEL, PlatformMark, StatusPill } from "@/components/ui";
import { importCanvaAction, uploadToLibraryAction, useLibraryImageAction } from "../create/actions";
import { connectCanvaAction } from "../keys-actions";
import { SearchPill } from "@/components/search-pill";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "designs", label: "Designs" },
  { key: "posts", label: "Posts" },
  { key: "canva", label: "Import from Canva" },
] as const;

const SOURCES: Record<string, string> = { studio: "Design studio", ai: "AI generated", canva: "Canva", upload: "Uploaded", library: "From the library", template: "Template" };
const panel = "rounded-[24px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.2)]";
const PAGE = 48;

type SP = { tab?: string; q?: string; platform?: string; source?: string; status?: string; format?: string; page?: string; cq?: string; next?: string };

function Thumb({ d, alt = "" }: { d: typeof designs.$inferSelect; alt?: string }) {
  return (
    <span className="flex aspect-square items-center justify-center overflow-hidden rounded-[16px] bg-shell p-3 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] transition-transform group-hover:-translate-y-1">
      <span className="block max-h-full overflow-hidden rounded-[8px]" style={{ aspectRatio: `${d.width} / ${d.height}`, height: d.height >= d.width ? "100%" : undefined, width: d.width > d.height ? "100%" : undefined }}>
        {d.svg ? (
          <span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: d.svg }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/designs/${d.id}/image`} alt={alt} className="h-full w-full object-contain" loading="lazy" />
        )}
      </span>
    </span>
  );
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser("viewer");
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "designs";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const db = await getDb();
  const n = sql<number>`count(*)::int`;
  const like = sp.q ? `%${sp.q.replace(/[%_]/g, "")}%` : null;

  const qs = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, String(v));
    return `/library?${p}`;
  };

  // Designs: everything ever made or imported (old superseded versions only when asked for).
  const dWhere: SQL[] = [];
  if (sp.status) dWhere.push(eq(designs.status, sp.status));
  else dWhere.push(ne(designs.status, "superseded"));
  if (sp.source) dWhere.push(eq(designs.source, sp.source));
  if (sp.format) dWhere.push(eq(designs.format, sp.format));
  if (sp.platform) dWhere.push(eq(posts.platform, sp.platform));
  if (like) dWhere.push(or(ilike(posts.hook, like), ilike(designs.templateName, like))!);

  const [designRows, designTotal, postRows, postTotal, counts] = await Promise.all([
    tab === "designs"
      ? db
          .select({ d: designs, hook: posts.hook, platform: posts.platform, postStatus: posts.status, setId: posts.setId })
          .from(designs)
          .leftJoin(posts, eq(posts.id, designs.postId))
          .where(and(...dWhere))
          .orderBy(desc(designs.createdAt))
          .limit(PAGE)
          .offset((page - 1) * PAGE)
      : Promise.resolve([]),
    tab === "designs" ? db.select({ n }).from(designs).leftJoin(posts, eq(posts.id, designs.postId)).where(and(...dWhere)).then((r) => r[0]?.n ?? 0) : Promise.resolve(0),
    tab === "posts"
      ? db
          .select()
          .from(posts)
          .where(and(ne(posts.status, "test_data"), sp.platform ? eq(posts.platform, sp.platform) : undefined, sp.status ? eq(posts.status, sp.status) : undefined, like ? or(ilike(posts.hook, like), ilike(posts.caption, like)) : undefined))
          .orderBy(desc(posts.createdAt))
          .limit(PAGE)
          .offset((page - 1) * PAGE)
      : Promise.resolve([]),
    tab === "posts"
      ? db
          .select({ n })
          .from(posts)
          .where(and(ne(posts.status, "test_data"), sp.platform ? eq(posts.platform, sp.platform) : undefined, sp.status ? eq(posts.status, sp.status) : undefined, like ? or(ilike(posts.hook, like), ilike(posts.caption, like)) : undefined))
          .then((r) => r[0]?.n ?? 0)
      : Promise.resolve(0),
    db
      .select({ source: designs.source, n })
      .from(designs)
      .where(ne(designs.status, "superseded"))
      .groupBy(designs.source),
  ]);
  const totalDesigns = counts.reduce((a, c) => a + c.n, 0);

  // Latest design per post for the Posts tab.
  const thumbs = new Map<string, typeof designs.$inferSelect>();
  if (postRows.length) {
    const ds = await db.select().from(designs).where(and(inArray(designs.postId, postRows.map((p) => p.id)), ne(designs.status, "superseded"))).orderBy(desc(designs.createdAt));
    for (const d of ds) if (d.postId && (!thumbs.has(d.postId) || d.status === "approved")) thumbs.set(d.postId, d);
  }

  // Canva tab.
  const canva = tab === "canva" ? await canvaStatus(db) : null;
  let canvaItems: CanvaListItem[] = [];
  let canvaNext: string | undefined;
  let canvaError = "";
  if (canva?.connected) {
    try {
      const r = await listCanvaDesigns(db, { query: sp.cq, continuation: sp.next });
      canvaItems = r.items;
      canvaNext = r.continuation;
    } catch (e) {
      canvaError = e instanceof Error ? e.message : String(e);
    }
  }
  const imported = canvaItems.length
    ? new Set((await db.select({ id: designs.canvaDesignId }).from(designs).where(and(inArray(designs.canvaDesignId, canvaItems.map((c) => c.id)), eq(designs.status, "library")))).map((r) => r.id))
    : new Set<string>();

  const total = tab === "designs" ? designTotal : postTotal;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-deepred">Library</p>
          <h1 className="mt-2 text-[2.4rem] font-medium leading-tight text-ink sm:text-[3rem]">
            Everything you&apos;ve <em className="text-deepred">made</em>
          </h1>
          <p className="mt-2 max-w-2xl text-[15px]">Every design and post, from the studio, Canva, uploads and AI drafts, in one place. Open, restyle, resize, reuse or download anything.</p>
        </div>
        <Link href="/create" className="btn btn-primary">
          ✦ Create something new
        </Link>
      </header>

      <nav aria-label="Library sections" className="flex flex-wrap items-center gap-3">
        <ul className="segmented">
          {TABS.map((t) => (
            <li key={t.key}>
              <Link href={`/library?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className="seg">
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
        <span className="text-[13px] text-charcoal">
          {totalDesigns} {totalDesigns === 1 ? "design" : "designs"} · {counts.map((c) => `${c.n} ${(SOURCES[c.source] ?? c.source).toLowerCase()}`).join(" · ")}
        </span>
      </nav>

      {tab !== "canva" && (
        <form className={`${panel} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end`} role="search">
          <input type="hidden" name="tab" value={tab} />
          <SearchPill id="lib-q" label="Search the library" placeholder={tab === "designs" ? "Search by headline or name…" : "Search hooks and captions…"} defaultValue={sp.q ?? ""} name="q" asForm={false} options={false} />
          <select name="platform" defaultValue={sp.platform ?? ""} className="select" aria-label="Platform">
            <option value="">All platforms</option>
            {Object.entries(PLATFORM_LABEL)
              .filter(([k]) => k !== "sandbox")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
          {tab === "designs" ? (
            <select name="source" defaultValue={sp.source ?? ""} className="select" aria-label="Made in">
              <option value="">Made anywhere</option>
              {Object.entries(SOURCES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          ) : (
            <span />
          )}
          <select name="status" defaultValue={sp.status ?? ""} className="select" aria-label="Status">
            <option value="">Any status</option>
            {(tab === "designs"
              ? [
                  ["draft", "Draft"],
                  ["proposed", "Awaiting approval"],
                  ["approved", "Approved"],
                  ["library", "Library item"],
                  ["in_canva", "In Canva"],
                  ["superseded", "Older versions"],
                ]
              : [
                  ["saved", "Draft"],
                  ["awaiting_content", "Awaiting content approval"],
                  ["awaiting_design", "Awaiting design approval"],
                  ["approved_for_publishing", "Approved"],
                  ["scheduled", "Scheduled"],
                  ["published", "Published"],
                ]
            ).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button className="btn btn-sm">Filter</button>
        </form>
      )}

      {tab === "designs" && (
        <>
          <details className={`${panel} p-5`}>
            <summary className="cursor-pointer font-bold text-deepred">Upload artwork to the library</summary>
            <form action={uploadToLibraryAction} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-[13px] font-bold text-ink">
                Image (PNG, JPEG or WebP)
                <input type="file" name="file" accept="image/png,image/jpeg,image/webp" required className="mt-1 block text-[13px] font-normal" />
              </label>
              <label className="min-w-[14rem] flex-1 text-[13px] font-bold text-ink">
                Name
                <input name="name" className="input mt-1" placeholder="e.g. Circle poster, December" />
              </label>
              <button className="btn btn-sm">Add to library</button>
            </form>
            <p className="mt-3 text-[12.5px]">Made it in Canva? Use the Import from Canva tab to bring designs straight in, or download a PNG from Canva and upload it here.</p>
          </details>

          {designRows.length === 0 ? (
            <p className={`${panel} p-8 text-center text-[15px]`}>Nothing matches. Clear the filters or create something new.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {designRows.map(({ d, hook, platform, setId }) => {
                const title = hook ?? d.templateName ?? DESIGN_FORMATS[d.format]?.label ?? "Design";
                return (
                  <li key={d.id} className="group flex flex-col">
                    <Link href={d.params ? `/create/${d.id}` : `/api/designs/${d.id}/image`} className="block text-charcoal no-underline" target={d.params ? undefined : "_blank"}>
                      <Thumb d={d} alt={title} />
                      <span className="mt-2 line-clamp-2 block text-[14px] font-bold leading-snug text-ink group-hover:underline">{title}</span>
                    </Link>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-charcoal">
                      {platform ? <PlatformMark platform={platform} /> : "Library"} · {DESIGN_FORMATS[d.format]?.label ?? d.format} · {SOURCES[d.source] ?? d.source}
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-[12px]">
                      <StatusPill status={d.status} />
                      <span>{formatBrisbane(d.createdAt)}</span>
                    </span>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] font-bold">
                      {d.params && <Link href={`/create/${d.id}`}>Edit</Link>}
                      {d.params && d.postId && <Link href={`/create?mode=restyle&design=${d.id}`}>Restyle or resize</Link>}
                      {setId && <Link href={`/create/set/${setId}`}>Set</Link>}
                      <a href={`/api/designs/${d.id}/image?download=1`}>Download</a>
                      {d.canvaEditUrl && (
                        <a href={d.canvaEditUrl} target="_blank" rel="noreferrer">
                          Canva <Chevron newTab />
                        </a>
                      )}
                    </div>
                    {!d.params && d.uploadPath && (
                      <form action={useLibraryImageAction} className="mt-2 flex gap-1.5">
                        <input type="hidden" name="designId" value={d.id} />
                        <select name="size" className="select !min-h-8 !py-1 text-[12px]" aria-label="Use as" defaultValue="instagram:ig_portrait">
                          {SIZE_OPTIONS.map((s) => (
                            <option key={s.key} value={s.key}>
                              {sizeName(s)}
                            </option>
                          ))}
                        </select>
                        <button className="btn btn-sm !min-h-8 shrink-0">Use</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {tab === "posts" &&
        (postRows.length === 0 ? (
          <p className={`${panel} p-8 text-center text-[15px]`}>No posts match.</p>
        ) : (
          <ul className={`${panel} divide-y divide-[rgb(188_0_7/0.2)]`}>
            {postRows.map((p) => {
              const d = thumbs.get(p.id);
              return (
                <li key={p.id} className="flex items-center gap-4 p-3 sm:p-4">
                  <span className="block h-16 w-16 shrink-0">{d ? <Thumb d={d} /> : <span className="flex h-16 w-16 items-center justify-center rounded-[14px] bg-shell text-[11px]">No design</span>}</span>
                  <span className="min-w-0 flex-1">
                    <Link href={p.status === "published" ? `/archive?open=${p.id}` : `/content?post=${p.id}#${p.id}`} className="block truncate text-[15px] font-bold text-ink no-underline hover:text-deepred">
                      {p.hook}
                    </Link>
                    <span className="block truncate text-[12.5px] text-charcoal">
                      <PlatformMark platform={p.platform} /> · {p.format} · made {formatBrisbane(p.createdAt)}
                      {p.scheduledAt && ["scheduled", "published"].includes(p.status) ? ` · ${p.status === "published" ? "published" : "goes out"} ${formatBrisbane(p.publishedAt ?? p.scheduledAt)}` : ""}
                    </span>
                  </span>
                  <span className="hidden sm:block">
                    <StatusPill status={p.status} />
                  </span>
                  {p.setId && (
                    <Link href={`/create/set/${p.setId}`} className="hidden text-[12.5px] font-bold md:block">
                      Set
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ))}

      {tab === "canva" && (
        <section className="space-y-5">
          {!canva?.configured ? (
            <div className={`${panel} p-6`}>
              <h2 className="text-[1.6rem] font-medium text-ink">Connect Canva to import designs</h2>
              <p className="mt-2 text-[14.5px]">Add your Canva Connect client ID and secret in Settings, then connect your account. Your Canva designs then appear here to import with one click. Until then, download a PNG from Canva and upload it on the Designs tab.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/settings#keys" className="btn btn-primary btn-sm">
                  Add the Canva keys
                </Link>
                <Link href="/library?tab=designs" className="btn btn-sm">
                  Upload a PNG instead
                </Link>
              </div>
            </div>
          ) : !canva.connected ? (
            <div className={`${panel} p-6`}>
              <h2 className="text-[1.6rem] font-medium text-ink">Connect your Canva account</h2>
              <p className="mt-2 text-[14.5px]">Sign in to Canva once and your designs appear here to bring into the studio.</p>
              <form action={connectCanvaAction} className="mt-4">
                <button className="btn btn-primary btn-sm">Connect Canva</button>
              </form>
            </div>
          ) : (
            <>
              <form className="flex flex-wrap items-end gap-3" role="search">
                <input type="hidden" name="tab" value="canva" />
                <div className="min-w-[16rem] flex-1">
                  <SearchPill id="canva-q" label="Search your Canva designs" placeholder="Search your Canva designs…" defaultValue={sp.cq ?? ""} name="cq" asForm={false} options={false} />
                </div>
                <p className="text-[13px] text-charcoal">Connected{canva.name ? ` as ${canva.name}` : ""}</p>
              </form>
              {canvaError && (
                <p className="rounded-[18px] bg-deepred px-4 py-3 font-bold text-white" role="alert">
                  {canvaError}
                </p>
              )}
              {canvaItems.length === 0 && !canvaError ? (
                <p className={`${panel} p-8 text-center text-[15px]`}>No Canva designs found.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                  {canvaItems.map((c) => (
                    <li key={c.id} className="flex flex-col">
                      <span className="flex aspect-square items-center justify-center overflow-hidden rounded-[16px] bg-shell p-3 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
                        {c.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.thumbnail} alt={c.title} className="max-h-full max-w-full rounded-[8px] object-contain" loading="lazy" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="text-[12px]">No preview</span>
                        )}
                      </span>
                      <span className="mt-2 line-clamp-2 text-[14px] font-bold leading-snug text-ink">{c.title}</span>
                      <span className="text-[12px] text-charcoal">{c.pages && c.pages > 1 ? `${c.pages} pages · first page imports` : "1 page"}</span>
                      <form action={importCanvaAction} className="mt-2 flex flex-wrap items-center gap-2">
                        <input type="hidden" name="canvaId" value={c.id} />
                        <input type="hidden" name="title" value={c.title} />
                        <input type="hidden" name="editUrl" value={c.editUrl ?? ""} />
                        <button className="btn btn-sm">{imported.has(c.id) ? "Re-import" : "Import"}</button>
                        {c.editUrl && (
                          <a href={c.editUrl} target="_blank" rel="noreferrer" className="text-[12.5px] font-bold">
                            Open <Chevron newTab />
                          </a>
                        )}
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              {canvaNext && (
                <Link href={qs({ next: canvaNext })} className="btn btn-sm">
                  More Canva designs
                </Link>
              )}
            </>
          )}
        </section>
      )}

      {tab !== "canva" && pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-3">
          {page > 1 && (
            <Link href={qs({ page: String(page - 1) })} className="btn btn-sm">
              <Chevron to="left" /> Newer
            </Link>
          )}
          <span className="text-[13px]">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={qs({ page: String(page + 1) })} className="btn btn-sm">
              Older <Chevron />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

