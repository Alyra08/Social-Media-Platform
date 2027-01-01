import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { assets } from "@/db/schema";
import { PageHeader } from "@/components/ui";
import { colours, textOnColourViolation, type ColourName } from "@/lib/brand/tokens";
import { formatBrisbane } from "@/lib/scheduling";
import { aiEnabled } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { DICTIONARY, EYE_HABITS, NEVER_WORDS, TASTE, VALUES } from "@/lib/taste";
import { deleteAsset, updateAssetContent, uploadAsset } from "../actions";
import { TasteTest } from "./taste-test";

const KINDS: Record<string, string> = {
  guideline: "Brand guidelines",
  strategy: "Brand strategy",
  logo: "Logos and variations",
  colour: "Colours",
  font: "Typography",
  template: "Approved templates",
  photo: "Photography and imagery",
  clip: "Clips to use again",
  example: "Design examples",
  campaign: "Previous campaigns",
  messaging: "Messaging and positioning",
  tone: "Tone of voice examples",
  language: "Approved and prohibited language",
  reference: "Visual references and inspiration",
};

const SWATCHES: { name: ColourName; label: string; role: string }[] = [
  { name: "signal", label: "Lipstick Red", role: "The voice. Headlines, links, buttons" },
  { name: "hot", label: "Fierce Pink", role: "The edge. Feature blocks, big bold words" },
  { name: "rose", label: "Coral", role: "The warmth. Quote blocks, badges" },
  { name: "tangerine", label: "Vermilion", role: "The energy. Giant poster words, one bold band" },
  { name: "sunshine", label: "Sunshine", role: "The wink. Stickers and highlights, sparingly" },
  { name: "blush", label: "Poster Pink", role: "The canvas. Poster sections, chips" },
  { name: "shell", label: "Poster Pink Light", role: "Large calm sections, success messages" },
  { name: "roseMist", label: "Fierce Pink Light", role: "Feature cards, chips" },
  { name: "candy", label: "Coral Light", role: "Cards, quotes, form fills" },
  { name: "peach", label: "Vermilion Light", role: "Warm sections, highlights" },
  { name: "peachCream", label: "Sunshine Light", role: "Warnings, tips, reminders" },
  { name: "redMist", label: "Lipstick Red Light", role: "Error messages, quiet red panels" },
  { name: "charcoal", label: "Charcoal", role: "All body text" },
  { name: "deepInk", label: "Deep Ink", role: "Emphasis, hover, focus" },
];

export default async function BrandPage() {
  const user = await requireUser("viewer");
  const db = await getDb();
  const rows = await db.select().from(assets).orderBy(desc(assets.isSourceOfTruth), desc(assets.createdAt));
  const brief = rows.find((r) => r.kind === "guideline" && r.isSourceOfTruth);

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Brand guidelines and asset library" title="The source of truth." emphasis="source of truth" />

      <section>
        <h2 className="mb-4">Colour, with the rules built <em>in</em></h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-7">
          {SWATCHES.map((s) => {
            const bright = ["signal", "hot", "tangerine"].includes(s.name);
            const dark = ["charcoal", "deepInk"].includes(s.name);
            const inkOnly = ["rose", "sunshine"].includes(s.name);
            const textOk = !textOnColourViolation(s.name, bright || dark ? "white" : inkOnly ? "deepInk" : "charcoal", { sizePx: 24 });
            return (
              <figure key={s.name} className="card p-3">
                <div className="flex h-20 items-end rounded-[14px] p-2" style={{ background: colours[s.name] }}>
                  {textOk && (
                    <span className={`font-serif text-2xl ${bright || dark ? "text-white" : inkOnly ? "text-ink" : "text-charcoal"}`}>Aa</span>
                  )}
                </div>
                <figcaption className="mt-2 text-sm">
                  <strong className="text-ink">{s.label}</strong> {colours[s.name]}
                  <br />
                  {s.role}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <p className="label text-deepred">Typography</p>
          <p className="mt-3 font-serif text-4xl font-light text-signal">
            Headlines are <em className="text-deepred">light</em>.
          </p>
          <p className="poster mt-3 text-4xl">One big statement</p>
          <p className="poster poster-outline text-4xl">outlined beneath</p>
          <p className="script mt-2 text-5xl">together.</p>
          <p className="mt-3">Body copy is Nunito Sans at 17px, in Charcoal on the lights.</p>
          <p className="label mt-3 text-deepred">Labels are Nunito Sans bold, uppercase and tracked</p>
          <p className="mt-3 text-sm">Silk Serif ExtraLight is shown with its fallback, Cormorant Garamond, until its licence file is added.</p>
        </div>
        <div className="card-tint">
          <p className="label text-deepred">Fixed lines (never rewritten)</p>
          <p className="mt-2 font-serif text-2xl font-light text-deepred">Unapologetically fierce. Beautifully imperfect.</p>
          <p className="mt-2 font-serif text-xl font-light text-ink">A space for the unapologetically fierce, beautifully imperfect woman.</p>
          <p className="label mt-5 text-deepred">Calls to action</p>
          <p>Get the Sunday note · See the next circle · Join the circle · Read the full story</p>
          <p className="label mt-5 text-deepred">Also checked automatically</p>
          <p>
            No exclamation marks, no emoji and no war or army language. The words to avoid are in the <Link href="#dictionary">dictionary</Link>.
          </p>
        </div>
      </section>

      <section id="taste" aria-labelledby="taste-title" className="scroll-mt-6 border-t border-[rgb(188_0_7/0.2)] pt-12">
        <h2 id="taste-title" className="text-[2rem] sm:text-[2.5rem]">
          What tasteful <em>means here</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Mostly it means doing less, more often. Ask the question before you approve a design.</p>
        <ol className="mt-8 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {TASTE.map((t) => (
            <li key={t.rule}>
              <h3 className="text-[1.5rem] font-medium text-ink">{t.rule}</h3>
              <p className="mt-1.5 text-[15px]">{t.why}</p>
              <p className="mt-2 font-serif text-[1.2rem] italic leading-snug text-deepred">{t.ask}</p>
            </li>
          ))}
        </ol>
        <dl className="mt-10 grid gap-x-12 gap-y-5 border-t border-[rgb(188_0_7/0.2)] pt-6 text-[15px] md:grid-cols-2">
          {EYE_HABITS.map((h) => (
            <div key={h.name}>
              <dt className="font-bold text-ink">{h.name}</dt>
              <dd className="mt-1">{h.what}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="values" aria-labelledby="values-title" className="scroll-mt-6 border-t border-[rgb(188_0_7/0.2)] pt-12">
        <h2 id="values-title" className="text-[2rem] sm:text-[2.5rem]">
          Three things <em>she can see</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Anyone can write &ldquo;we care&rdquo;. These are what you do, drawn from your brief. Change any that aren&apos;t true.</p>
        <ul className="mt-8 grid gap-x-12 gap-y-9 lg:grid-cols-3">
          {VALUES.map((v) => (
            <li key={v.name} className="text-[15px]">
              <h3 className="text-[1.7rem] font-medium text-deepred">{v.name}</h3>
              <p className="mt-1.5">{v.seen}</p>
              <p className="mt-3">
                <strong className="text-ink">A post that shows it.</strong> {v.post}
              </p>
              <p className="mt-3 font-serif text-[1.3rem] italic leading-snug text-ink">&ldquo;{v.line}&rdquo;</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="dictionary" aria-labelledby="dictionary-title" className="scroll-mt-6 rounded-[22px] bg-shell px-6 py-9 sm:px-12 sm:py-12">
        <h2 id="dictionary-title" className="border-b border-[rgb(188_0_7/0.2)] pb-5 text-[2rem] sm:text-[2.5rem]">
          The SBF <em>dictionary</em>
        </h2>
        <dl className="mt-6 gap-x-14 md:columns-2">
          {DICTIONARY.map((d) => (
            <div key={d.word} className="break-inside-avoid pb-5">
              <dt className="font-serif text-[1.5rem] font-medium leading-tight text-deepred">
                {d.word} <span className="text-[1.05rem] font-normal italic text-charcoal">{d.kind}</span>
              </dt>
              <dd className="mt-0.5 text-[15px]">{d.means}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 border-t border-[rgb(188_0_7/0.2)] pt-5">
          <p className="label text-deepred">Not in this dictionary</p>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-serif text-[1.2rem]">
            {NEVER_WORDS.map((w) => (
              <s key={w} className="decoration-deepred/60">
                {w}
              </s>
            ))}
          </p>
        </div>
      </section>

      <section id="taste-test" aria-labelledby="taste-test-title" className="scroll-mt-6">
        <h2 id="taste-test-title" className="text-[2rem] sm:text-[2.5rem]">
          Show it what <em>you like</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Add posts you love and posts that aren&apos;t for you. The studio finds what separates them, and you decide which rules to keep.</p>
        <TasteTest ai={aiEnabled()} canUse={user.role === "owner"} />
      </section>

      {brief && (
        <section>
          <h2 className="mb-2">Brand <em>brief</em></h2>
          <p className="mb-3 text-[15px]">Every piece of AI-generated research, copy, design and reply is written against this brief. Editing it creates a new version (v{brief.version}).</p>
          <form action={updateAssetContent} className="card space-y-3">
            <input type="hidden" name="id" value={brief.id} />
            <textarea name="content" defaultValue={brief.content ?? ""} className="textarea min-h-[420px] text-[15px]" aria-label="Brand brief" />
            <button className="btn btn-primary">Save brand brief</button>
          </form>
        </section>
      )}

      <section>
        <h2 className="mb-4">Add to the <em>library</em></h2>
        <form action={uploadAsset} className="card grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          <label className="text-sm">
            Type
            <select name="kind" className="select">
              {Object.entries(KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Name
            <input name="name" className="input" placeholder="e.g. Primary wordmark, red" />
          </label>
          <label className="text-sm md:col-span-2">
            File (images, video, PDF, Word, fonts — up to 24 MB)
            <input type="file" name="file" className="mt-1 block w-full min-w-0 text-sm" />
          </label>
          <label className="text-sm md:col-span-2">
            Or text (tone of voice examples, approved language, messaging)
            <textarea name="content" className="textarea" />
          </label>
          <label className="text-sm md:col-span-2">
            Tags (comma separated)
            <input name="tags" className="input" placeholder="circle, founder, or a feeling: warm, dry, unhurried" />
          </label>
          <p className="text-sm md:col-span-2">Upload the logo as type “Logos”: the design engine uses the newest one on every design.</p>
          <button className="btn md:justify-self-start">Add to library</button>
        </form>
      </section>

      {Object.entries(KINDS).map(([kind, label]) => {
        const list = rows.filter((r) => r.kind === kind && !(r.kind === "guideline" && r.isSourceOfTruth));
        if (!list.length) return null;
        return (
          <section key={kind}>
            <h3 className="mb-3">{label}</h3>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {list.map((a) => (
                <li key={a.id} className="card">
                  {a.path && a.mime?.startsWith("image/") && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/files/${a.id}`} alt={a.name} className="mb-2 max-h-40 rounded-[14px] object-contain" />
                  )}
                  {a.path && a.mime?.startsWith("video/") && <video src={`/api/files/${a.id}`} controls preload="metadata" aria-label={a.name} className="mb-2 max-h-56 w-full rounded-[14px] bg-shell" />}
                  <p className="font-bold text-ink">{a.name}</p>
                  {a.content && <p className="mt-1 line-clamp-4 whitespace-pre-line text-sm">{a.content}</p>}
                  <p className="mt-1 text-sm">
                    {a.tags.join(", ")} {a.path && <a href={`/api/files/${a.id}`}>Open file</a>} · {formatBrisbane(a.createdAt)}
                  </p>
                  {!a.isSourceOfTruth && (
                    <form action={deleteAsset} className="mt-2">
                      <input type="hidden" name="id" value={a.id} />
                      <button className="btn btn-sm">Remove</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
