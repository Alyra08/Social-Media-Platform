import { Chevron } from "@/components/chevron";
import { CanvaDesk } from "./canva-desk";
import Link from "next/link";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { designs, posts, type DesignParams } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai/client";
import { DESIGN_FORMATS, renderDesignSvg } from "@/lib/design/render";
import { applyPreset } from "@/lib/design/sets";
import { SIZE_OPTIONS, STYLE_PRESETS, sizeName } from "@/lib/design/presets";
import { logoHref } from "@/lib/design/studio";
import { ConfettiBackdrop, PLATFORM_LABEL, PlatformMark, StatusPill } from "@/components/ui";
import { ReviewPanel, StudioPrompt, type StyleCard } from "./studio-client";
import { blankPostAction, resizeAction, restyleAction } from "./actions";

export const dynamic = "force-dynamic";

const MODES = [
  { key: "create", label: "Create a post" },
  { key: "canva", label: "Make it in Canva" },
  { key: "restyle", label: "Restyle a design" },
  { key: "review", label: "Brand review" },
] as const;

const SAMPLE: DesignParams = { layout: "poster", lead: "signal", canvas: "blush", headline: "Choose yourself, every time.", emphasis: "every time", motifs: [], headlineScale: 1.05, logoScale: 0.9, textDensity: 0.8 };

/** Flat brand field behind the prompt: tints, arches and hearts (no gradients). */
function Field({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-white px-4 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] py-10 sm:px-8 sm:py-14">
      <div className="relative">{children}</div>
    </div>
  );
}

const panel = "rounded-[24px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.2)]";

function Preview({ d, className = "" }: { d: typeof designs.$inferSelect; className?: string }) {
  return d.svg ? (
    <span className={`block [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: d.svg }} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/designs/${d.id}/image`} alt="" className={`object-contain ${className}`} loading="lazy" />
  );
}

export default async function DesignStudio({ searchParams }: { searchParams: Promise<{ mode?: string; design?: string; day?: string }> }) {
  await requireUser("editor");
  const sp = await searchParams;
  const mode = sp.mode ?? "create";
  const db = await getDb();
  const demo = !aiEnabled();

  const working = await db
    .select({ d: designs, hook: posts.hook, platform: posts.platform, setId: posts.setId, postStatus: posts.status })
    .from(designs)
    .innerJoin(posts, eq(posts.id, designs.postId))
    .where(and(isNotNull(designs.params), inArray(designs.status, ["proposed", "approved", "changes_requested", "draft"])))
    .orderBy(desc(designs.createdAt))
    .limit(mode === "restyle" ? 30 : 8);

  // Style gallery thumbnails, rendered from the real engine so what you pick is what you get.
  const styles: StyleCard[] = [
    { key: "auto", name: "Let Ava choose", hint: "Picked to suit the idea" },
    ...STYLE_PRESETS.map((p) => ({ key: p.key, name: p.name, hint: p.hint, svg: renderDesignSvg({ format: "ig_square", params: applyPreset(SAMPLE, p.key) }) })),
  ];

  const selected = mode === "restyle" && sp.design ? await db.query.designs.findFirst({ where: eq(designs.id, sp.design) }) : null;
  const selectedPost = selected?.postId ? await db.query.posts.findFirst({ where: eq(posts.id, selected.postId) }) : null;
  const logo = selected ? await logoHref(db) : undefined;

  return (
    <div className="space-y-10">
      <header className="grid gap-6 px-6 pb-6 pt-52 sm:px-10 sm:pt-64 md:grid-cols-[minmax(0,1fr)_22rem] md:items-end">
        <ConfettiBackdrop fade="55%" />
        <div>
          <p className="label text-deepred">Design studio</p>
          <h1 className="mt-3 text-[2.6rem] font-medium leading-[1.02] text-ink sm:text-6xl">
            Your design{" "}
            <span className="script inline-block text-[1.2em] font-normal leading-none text-deepred" style={{ transform: "translateY(0.08em)" }}>
              studio
            </span>
          </h1>
        </div>
        <p className="text-[15.5px] leading-relaxed">
          One idea, every platform. Describe it once and the studio makes it in each size you need, in your brand, with the best time to post. Restyle anything in a click, and check it all against the brief.
        </p>
      </header>

      <nav aria-label="Studio mode" className="flex flex-wrap items-center justify-center gap-3">
        <ul className="segmented justify-center">
          {MODES.map((m) => (
            <li key={m.key}>
              <Link href={`/create?mode=${m.key}`} aria-current={mode === m.key ? "page" : undefined} className="seg">
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/library" className="btn">
          Your library <Chevron />
        </Link>
      </nav>

      {mode === "canva" ? (
        <CanvaDesk day={sp.day} />
      ) : mode === "review" ? (
        <Field>
          <ReviewPanel designs={working.map(({ d, hook, platform }) => ({ id: d.id, label: `${hook.slice(0, 60)} · ${PLATFORM_LABEL[platform] ?? platform} · ${DESIGN_FORMATS[d.format]?.label ?? d.format}` }))} />
        </Field>
      ) : mode === "restyle" ? (
        selected && selected.params ? (
          <section aria-labelledby="restyle" className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <div className="space-y-4">
              <div className={`${panel} p-4`}>
                <div className="mx-auto overflow-hidden rounded-[14px] bg-blush" style={{ aspectRatio: `${selected.width} / ${selected.height}`, maxHeight: 460 }}>
                  <Preview d={selected} className="h-full w-full" />
                </div>
                <p className="mt-3 text-[15px] font-bold text-ink">{selectedPost?.hook}</p>
                <p className="text-[12.5px]">
                  <PlatformMark platform={selectedPost?.platform ?? ""} /> · {DESIGN_FORMATS[selected.format]?.label} · <StatusPill status={selected.status} />
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/create/${selected.id}`} className="btn btn-sm">
                    Open in the editor
                  </Link>
                  {selectedPost?.setId && (
                    <Link href={`/create/set/${selectedPost.setId}`} className="btn btn-sm">
                      See its set
                    </Link>
                  )}
                  <Link href="/create?mode=restyle" className="btn btn-sm">
                    Pick another
                  </Link>
                </div>
              </div>
              <form action={resizeAction} className={`${panel} p-5`}>
                <input type="hidden" name="designId" value={selected.id} />
                <p className="label text-deepred">Resize for other platforms</p>
                <p className="mt-1 text-[13px]">Each size becomes its own draft post in the same set, with the same words and look.</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SIZE_OPTIONS.filter((s) => !(s.format === selected.format && s.platform === selectedPost?.platform)).map((s) => (
                    <label key={s.key} className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-shell px-3 py-1.5 text-[12.5px] font-semibold text-ink ring-1 ring-inset ring-[rgb(59_42_48/0.24)] has-[:checked]:bg-deepred has-[:checked]:text-white">
                      <input type="checkbox" name="sizes" value={s.key} className="sr-only" />
                      {sizeName(s)} <span className="font-normal opacity-80">{s.ratio}</span>
                    </label>
                  ))}
                </div>
                <button className="btn btn-primary mt-4 w-full">Resize into a set</button>
              </form>
            </div>
            <div>
              <h2 id="restyle" className="text-[2rem] font-medium text-ink">
                Try it in another <em className="text-deepred">look</em>
              </h2>
              <p className="mb-5 mt-1 text-[14.5px]">Same words, a different brand look. Picking one makes a new draft version; an approved design is never changed underneath you.</p>
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {STYLE_PRESETS.map((p) => {
                  const params = applyPreset(selected.params!, p.key);
                  const current = params.layout === selected.params!.layout && params.lead === selected.params!.lead && params.canvas === selected.params!.canvas;
                  return (
                    <li key={p.key}>
                      <form action={restyleAction.bind(null, selected.id, p.key)}>
                        <button className="group block w-full text-left" disabled={current}>
                          <span className={`block overflow-hidden rounded-[14px] bg-white transition-all ${current ? "ring-[3px] ring-inset ring-deepred" : "ring-1 ring-inset ring-[rgb(59_42_48/0.24)] group-hover:-translate-y-0.5 group-hover:ring-ink"}`} style={{ aspectRatio: `${selected.width} / ${selected.height}` }}>
                            <span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderDesignSvg({ format: selected.format, params, logoHref: logo }) }} />
                          </span>
                          <span className="mt-1.5 block text-[13.5px] font-bold text-ink">
                            {p.name}
                            {current && <span className="ml-1.5 text-[11.5px] font-semibold text-deepred">Current</span>}
                          </span>
                          <span className="block text-[12px] text-charcoal">{p.hint}</span>
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ) : (
          <section aria-labelledby="restyle-pick">
            <h2 id="restyle-pick" className="mb-1 text-[2rem] font-medium text-ink">
              Pick a design to <em className="text-deepred">restyle</em>
            </h2>
            <p className="mb-6 text-[14.5px]">See it in every brand look side by side, or resize it for other platforms in one go. Canva and uploaded artwork live in your library.</p>
            {working.length === 0 ? (
              <p className={`${panel} p-6 text-[15px]`}>No designs yet. Create one first.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {working.map(({ d, hook, platform }) => (
                  <li key={d.id}>
                    <Link href={`/create?mode=restyle&design=${d.id}`} className="group block text-charcoal no-underline">
                      <span className="flex aspect-square items-center justify-center overflow-hidden rounded-[18px] bg-shell p-3 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] transition-transform group-hover:-translate-y-0.5">
                        <span className="block max-h-full overflow-hidden rounded-[8px]" style={{ aspectRatio: `${d.width} / ${d.height}`, height: d.height >= d.width ? "100%" : undefined, width: d.width > d.height ? "100%" : undefined }}>
                          <Preview d={d} className="h-full w-full" />
                        </span>
                      </span>
                      <span className="mt-2 line-clamp-2 block text-[14px] font-bold leading-snug text-ink group-hover:underline">{hook}</span>
                      <span className="block text-[12px]">
                        <PlatformMark platform={platform} /> · {DESIGN_FORMATS[d.format]?.label ?? d.format}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      ) : (
        <>
          <Field>
            <StudioPrompt demo={demo} styles={styles} />
          </Field>
          <section aria-labelledby="blank" className={`${panel} p-5 sm:p-7`}>
            <h2 id="blank" className="text-[2rem] font-medium leading-tight text-ink">
              Or write it <em className="text-deepred">yourself</em>
            </h2>
            <p className="mb-5 mt-1 text-[14.5px]">Start with your headline and a blank caption. It doesn&apos;t use AI credit.</p>
            <form action={blankPostAction} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
              <label className="block text-[13.5px] sm:col-span-full">
                Headline
                <input name="headline" required maxLength={140} className="input mt-1" placeholder="We saved you a seat." />
              </label>
              <label className="block text-[13.5px]">
                Size
                <select name="size" className="select mt-1">
                  {SIZE_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {sizeName(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[13.5px]">
                Day (optional)
                <input name="day" type="date" defaultValue={/^\d{4}-\d{2}-\d{2}$/.test(sp.day ?? "") ? sp.day : ""} className="input mt-1" />
              </label>
              <button className="btn w-full sm:col-span-full xl:col-span-1 xl:w-auto">Start writing</button>
            </form>
          </section>
          {working.length > 0 && (
            <section aria-labelledby="recent">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <h2 id="recent" className="text-[2rem] font-medium text-ink">
                  Recent <em className="text-deepred">designs</em>
                </h2>
                <Link href="/library" className="btn btn-sm">
                  See everything in the library
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {working.slice(0, 8).map(({ d, hook, platform, setId }) => (
                  <li key={d.id}>
                    <Link href={setId ? `/create/set/${setId}` : `/create/${d.id}`} className="group block text-charcoal no-underline">
                      <span className="flex aspect-square items-center justify-center overflow-hidden rounded-[18px] bg-shell p-3 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] transition-transform group-hover:-translate-y-0.5">
                        <span className="block max-h-full overflow-hidden rounded-[8px]" style={{ aspectRatio: `${d.width} / ${d.height}`, height: d.height >= d.width ? "100%" : undefined, width: d.width > d.height ? "100%" : undefined }}>
                          <Preview d={d} className="h-full w-full" />
                        </span>
                      </span>
                      <span className="mt-2 line-clamp-2 block text-[14px] font-bold leading-snug text-ink group-hover:underline">{hook}</span>
                      <span className="block text-[12px]">
                        <PlatformMark platform={platform} /> · {DESIGN_FORMATS[d.format]?.label ?? d.format}
                        {setId ? " · in a set" : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
