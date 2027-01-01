"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { BOARDS, type Concept, CONCEPT_TYPES, type Feed, LEADS_MAX, LIKES, type Like, mainColours, nearestBrand } from "@/lib/concepts";
import { FeedFields, FeedSection } from "./feed";
import { addConceptAction, bringInLibraryAction, changeConceptAction, learnFromAction } from "./actions";

const src = (c: Concept) => `/api/files/${c.id}`;
const isPicture = (c: Concept) => Boolean(c.mime?.startsWith("image/"));
const TINTS = ["bg-shell", "bg-peachcream", "bg-candy", "bg-peach", "bg-rosemist"];
const PAGE = 40;
type Say = (r: { ok: string } | { error: string }) => boolean;

/** Reads a picture's main colours in the browser. Nothing is sent anywhere to do it. */
async function coloursOf(url: string): Promise<string[]> {
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, 64, 64);
    return mainColours(g.getImageData(0, 0, 64, 64).data);
  } catch {
    return [];
  }
}

export function Centre({ concepts, waiting, ai, canEdit, children }: { concepts: Concept[]; waiting: number; ai: boolean; canEdit: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [board, setBoard] = useState("");
  const [like, setLike] = useState("");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [removed, setRemoved] = useState<Concept | null>(null);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();

  const say: Say = (r) => {
    const ok = "ok" in r;
    setSaid(ok ? r.ok : r.error);
    if (ok) router.refresh();
    return ok;
  };
  const leads = concepts.filter((c) => c.lead);
  const boards = [...new Set([...BOARDS, ...concepts.map((c) => c.board)])].filter((b) => concepts.some((c) => c.board === b));
  const words = q.trim().toLowerCase();
  // What she adds comes first, then the look of things, with saved advice posts last.
  const rank = (c: Concept) => (!c.from?.startsWith("library:") ? 0 : c.board === "Content ideas" ? 2 : 1);
  const found = [...concepts].sort((a, b) => rank(a) - rank(b)).filter((c) => (!board || c.board === board) && (!like || c.likes.includes(like as Like)) && (!words || [c.name, c.why, c.link, c.board, c.lesson?.works, c.lesson?.ours].join(" ").toLowerCase().includes(words)));
  const current = concepts.find((c) => c.id === open);

  return (
    <div className="space-y-16">
      {canEdit && <Add say={say} />}

      <section aria-labelledby="leads-title">
        <h2 id="leads-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          The ones that <em>lead</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Up to {LEADS_MAX} references that set the direction. Ava and the design studio take their feeling from your notes here, never their words or artwork.</p>
        {leads.length ? <Collage leads={leads} onOpen={setOpen} /> : <p className="mt-5 rounded-[22px] bg-shell p-6 text-[15px] text-ink">None yet. Open anything below and choose Make this a lead.</p>}
      </section>

      <FeedSection concepts={concepts} canEdit={canEdit} say={say} onOpen={setOpen} />

      {children}

      <section aria-labelledby="all-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="all-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
            Your <em>boards</em>
          </h2>
          <input type="search" aria-label="Search your references" placeholder="Search your references" className="input !w-full sm:!w-72" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Boards">
          {["", ...boards].map((b) => (
            <Chip key={b} on={board === b} onClick={() => { setBoard(b); setShown(PAGE); }}>
              {b || "Everything"} <span className="lining-nums opacity-80">{b ? concepts.filter((c) => c.board === b).length : concepts.length}</span>
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px]" role="group" aria-label="What you like about it">
          {LIKES.filter((l) => concepts.some((c) => c.likes.includes(l))).map((l) => (
            <Chip key={l} on={like === l} onClick={() => setLike(like === l ? "" : l)}>
              {l}
            </Chip>
          ))}
        </div>

        {waiting > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-peachcream p-5 text-[15px] text-ink">
            <p className="max-w-2xl">
              {waiting} {waiting === 1 ? "reference" : "references"} you shared earlier {waiting === 1 ? "is" : "are"} ready to come in. The originals stay in your reference library folder.
            </p>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start(async () => void say(await bringInLibraryAction()))}>
              {busy ? "Bringing them in" : "Bring them in"}
            </button>
          </div>
        )}

        {found.length ? (
          <ul className="mt-6 columns-2 gap-4 md:columns-3 xl:columns-4">
            {found.slice(0, shown).map((c, i) => (
              <li key={c.id} className="mb-4 break-inside-avoid">
                <Card c={c} tint={TINTS[i % TINTS.length]} onOpen={() => setOpen(c.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-[22px] bg-shell p-6 text-[15px] text-ink">{concepts.length ? "Nothing matches that. Try another board or word." : "Nothing here yet. Add the first thing you love above."}</p>
        )}
        {found.length > shown && (
          <button type="button" className="btn mt-4" onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, found.length - shown)} more
          </button>
        )}
      </section>

      <p role="status" className={said ? "fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-[14px] bg-ink px-5 py-3 text-[14.5px] font-semibold text-white" : "sr-only"}>
        {said}
        {said && removed && (
          <button type="button" className="cursor-pointer text-white underline underline-offset-4" onClick={() => start(async () => { if (say(await changeConceptAction(removed.id, { hidden: false }))) setRemoved(null); })}>
            Put it back
          </button>
        )}
        {said && (
          <button type="button" className="cursor-pointer text-white/85" onClick={() => { setSaid(""); setRemoved(null); }}>
            Close
          </button>
        )}
      </p>

      {current && <Detail key={current.id} c={current} ai={ai} canEdit={canEdit} say={say} onClose={() => setOpen(null)} onRemoved={() => { setRemoved(current); setOpen(null); }} boards={boards} />}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-10 cursor-pointer rounded-[14px] px-3.5 text-[14px] font-semibold ring-1 ring-inset transition-colors ${on ? "bg-signal text-white ring-signal" : "bg-white text-ink ring-blush hover:bg-shell"}`}>
      {children}
    </button>
  );
}

function Swatches({ colours }: { colours: string[] }) {
  if (!colours.length) return null;
  return (
    <span className="flex h-2.5 overflow-hidden rounded-[4px]" aria-hidden>
      {colours.map((h) => (
        <span key={h} className="flex-1" style={{ background: h }} />
      ))}
    </span>
  );
}

function Face({ c, tint }: { c: Concept; tint: string }) {
  if (isPicture(c)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src(c)} alt="" loading="lazy" className="block w-full object-cover" />;
  }
  if (c.mime?.startsWith("video/")) return <video src={src(c)} muted playsInline preload="metadata" className="block w-full" />;
  return (
    <span className={`flex min-h-44 flex-col justify-between gap-4 p-5 ${c.link ? "feature" : tint}`}>
      <span className="label text-deepred">{c.mime === "application/pdf" ? "PDF" : c.link ? new URL(c.link).hostname.replace(/^www\./, "") : "Thought"}</span>
      <span className="line-clamp-5 font-serif text-[1.5rem] font-medium italic leading-tight text-ink">{c.link ? c.name : (c.why ?? c.name)}</span>
    </span>
  );
}

function Card({ c, tint, onOpen }: { c: Concept; tint: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group block w-full cursor-pointer overflow-hidden rounded-[18px] bg-white text-left ring-1 ring-inset ring-[rgb(188_0_7/0.2)] transition-transform duration-200 hover:-translate-y-0.5">
      <Face c={c} tint={tint} />
      <Swatches colours={c.colours} />
      <span className="block px-3.5 py-3">
        <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{c.name}</span>
        <span className="mt-0.5 block text-[12.5px]">
          {c.lead ? "Lead · " : ""}
          {c.likes.length ? c.likes.join(", ") : c.board}
        </span>
      </span>
    </button>
  );
}

/** Overlapping frames, like a board on a wall. On a phone they simply stack side by side. */
const SPOT = ["md:col-[1/6] md:row-[1/8]", "md:col-[5/9] md:row-[2/6]", "md:col-[8/13] md:row-[1/7]", "md:col-[3/7] md:row-[6/11]", "md:col-[7/11] md:row-[6/12]", "md:col-[1/4] md:row-[8/12]", "md:col-[10/13] md:row-[7/11]", "md:col-[4/8] md:row-[10/13]"];

function Collage({ leads, onOpen }: { leads: Concept[]; onOpen: (id: string) => void }) {
  if (leads.length < 3) {
    return (
      <ul className="mt-6 grid gap-5 md:grid-cols-2">
        {leads.map((c) => (
          <li key={c.id} className={`feature rounded-[28px] p-6 sm:p-8 ${leads.length === 1 ? "md:col-span-2" : ""}`}>
            <div className={leads.length === 1 ? "grid gap-x-10 gap-y-5 md:grid-cols-2" : "space-y-5"}>
              <div>
                {isPicture(c) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src(c)} alt="" className="mb-5 max-h-80 rounded-[18px] object-cover" />
                )}
                <p className="font-serif text-[1.9rem] font-medium leading-tight text-ink">{c.name}</p>
                {c.why && <p className="mt-2 text-[15px] text-ink">{c.why}</p>}
                <button type="button" className="btn btn-primary mt-5" onClick={() => onOpen(c.id)} aria-label={`Open ${c.name}`}>
                  Open it
                </button>
              </div>
              {c.lesson && <LessonNotes c={c} />}
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={`feature mt-6 grid grid-cols-2 gap-3 rounded-[28px] p-4 sm:p-8 md:grid-cols-12 md:gap-0 ${leads.length > 7 ? "md:grid-rows-[repeat(12,3.4rem)]" : leads.length > 3 ? "md:grid-rows-[repeat(11,3.4rem)]" : "md:grid-rows-[repeat(7,3.4rem)]"}`}>
      {leads.map((c, i) => (
        <li key={c.id} className={`relative min-h-40 transition-transform duration-300 focus-within:z-20 hover:z-20 hover:scale-[1.03] ${SPOT[i]}`}>
          <button type="button" onClick={() => onOpen(c.id)} aria-label={`Open ${c.name}`} className="absolute inset-0 cursor-pointer overflow-hidden rounded-[18px] bg-white text-left ring-4 ring-white">
            {isPicture(c) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src(c)} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className={`flex h-full items-center justify-center p-5 text-center font-serif text-[1.4rem] font-medium italic leading-tight text-ink ${TINTS[i % TINTS.length]}`}>{c.name}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function LessonNotes({ c }: { c: Concept }) {
  if (!c.lesson) return null;
  return (
    <dl className="space-y-3 text-[14.5px] leading-snug">
      {([["Why it works", c.lesson.works], ["Your version", c.lesson.ours], ["Leave behind", c.lesson.leave]] as const).map(([k, v]) => (
        <div key={k}>
          <dt className="font-bold text-ink">{k}</dt>
          <dd className="mt-0.5">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function LikePicker({ value, onChange }: { value: Like[]; onChange: (v: Like[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="What do you like about it?">
      {LIKES.map((l) => (
        <Chip key={l} on={value.includes(l)} onClick={() => onChange(value.includes(l) ? value.filter((x) => x !== l) : [...value, l])}>
          {l}
        </Chip>
      ))}
    </div>
  );
}

function Add({ say }: { say: Say }) {
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [link, setLink] = useState("");
  const [why, setWhy] = useState("");
  const [likes, setLikes] = useState<Like[]>([]);
  const [board, setBoard] = useState<string>(BOARDS[0]);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [over, setOver] = useState(false);
  const [step, setStep] = useState("");
  const [note, setNote] = useState("");
  const pick = useRef<HTMLInputElement>(null);

  const take = (list: Iterable<File>) => {
    const all = [...list];
    const good = all.filter((f) => CONCEPT_TYPES.includes(f.type) && f.size <= 24 * 1024 * 1024);
    setNote(good.length < all.length ? "Some were left out. Use pictures, short videos or PDFs under 24 MB." : "");
    setFiles((now) => [...now, ...good.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };
  // Copy a picture anywhere, then paste it anywhere on this page.
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])];
      if (!f.length) return;
      e.preventDefault();
      take(f);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  const save = async () => {
    const list = files.length ? files : [null];
    const left = [...files];
    for (const [i, f] of list.entries()) {
      setStep(list.length > 1 ? `Adding ${i + 1} of ${list.length}` : "Adding it");
      const d = new FormData();
      if (f) d.set("file", f.file);
      d.set("link", link);
      d.set("why", why);
      d.set("board", board);
      if (feed) d.set("feed", JSON.stringify(feed));
      d.set("likes", JSON.stringify(likes));
      if (f?.file.type.startsWith("image/")) d.set("colours", JSON.stringify(await coloursOf(f.url)));
      const r = await addConceptAction(d).catch(() => ({ error: "That didn't upload. Check the studio is running, then try again." }));
      if (!say(r)) {
        // Keep whatever didn't go in, so nothing has to be chosen twice.
        setFiles(left);
        return setStep("");
      }
      if (f) URL.revokeObjectURL(left.shift()!.url);
    }
    setFiles([]);
    setLink("");
    setWhy("");
    setLikes([]);
    setFeed(null);
    setStep("");
  };

  return (
    <section aria-labelledby="add-title" className="feature rounded-[28px] p-5 sm:p-8">
      <h2 id="add-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
        Add something <em>new</em>
      </h2>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <button
            type="button"
            onClick={() => pick.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              take(e.dataTransfer.files);
            }}
            className={`flex min-h-52 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed p-6 text-center transition-colors ${over ? "border-signal bg-white" : "border-deepred/40 bg-white/70 hover:bg-white"}`}
          >
            <span className="font-serif text-[1.7rem] font-medium leading-tight text-ink">Drop your pictures here</span>
            <span className="text-[14.5px] text-charcoal">Or choose them, or copy one and paste it. Short videos and PDFs work too.</span>
          </button>
          <input ref={pick} type="file" multiple accept={CONCEPT_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-label="Choose files" onChange={(e) => { take(e.target.files ?? []); e.target.value = ""; }} />
          {note && <p className="mt-2 text-[14px] font-semibold text-ink">{note}</p>}
          {files.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {files.map((f) => (
                <li key={f.url} className="relative">
                  {f.file.type.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.url} alt={f.file.name} className="h-20 w-20 rounded-[10px] object-cover" />
                  ) : (
                    <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[10px] bg-white p-1 text-center text-[11px] [overflow-wrap:anywhere]">{f.file.name}</span>
                  )}
                  <button type="button" aria-label={`Leave out ${f.file.name}`} disabled={Boolean(step)} onClick={() => setFiles((now) => now.filter((x) => x !== f))} className="absolute -right-2 -top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-ink text-[15px] leading-none text-white">
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-4">
          <label className="block text-[14.5px] font-semibold text-ink">
            A link, if there is one
            <input className="input mt-1" inputMode="url" placeholder="Paste a Reel, a post or a website" value={link} onChange={(e) => setLink(e.target.value)} />
          </label>
          <div>
            <p className="mb-2 text-[14.5px] font-semibold text-ink">What do you like?</p>
            <LikePicker value={likes} onChange={setLikes} />
          </div>
          <label className="block text-[14.5px] font-semibold text-ink">
            In your own words
            <textarea className="textarea mt-1" rows={3} maxLength={2000} value={why} onChange={(e) => setWhy(e.target.value)} />
          </label>
          <FeedFields value={feed} onChange={setFeed} />
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-[14.5px] font-semibold text-ink">
              Board
              <select className="select mt-1 block !w-auto" value={board} onChange={(e) => setBoard(e.target.value)}>
                {BOARDS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-primary mb-1.5" disabled={Boolean(step) || (!files.length && !link.trim() && !why.trim())} onClick={() => void save()}>
              {step || "Keep it"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Detail({ c, ai, canEdit, say, onClose, onRemoved, boards }: { c: Concept; ai: boolean; canEdit: boolean; say: Say; onClose: () => void; onRemoved: () => void; boards: string[] }) {
  const box = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(c.name);
  const [why, setWhy] = useState(c.why ?? "");
  const [likes, setLikes] = useState(c.likes);
  const [board, setBoard] = useState(c.board);
  const [feed, setFeed] = useState<Feed | null>(c.feed ?? null);
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  const [colours, setColours] = useState(c.colours);
  const picture = isPicture(c);

  useEffect(() => {
    box.current?.showModal();
    // Earlier pictures came in without their colours, so read them the first time each one is opened.
    if (!picture || c.colours.length) return;
    let live = true;
    void coloursOf(`/api/files/${c.id}`).then((found) => {
      if (!live || !found.length) return;
      setColours(found);
      if (canEdit) void changeConceptAction(c.id, { colours: found });
    });
    return () => {
      live = false;
    };
  }, [c.id, c.colours.length, picture, canEdit]);

  const send = (job: () => Promise<{ ok: string } | { error: string }>, then?: () => void) =>
    start(async () => {
      const r = await job();
      if ("error" in r) return setProblem(r.error);
      setProblem("");
      say(r);
      then?.();
    });

  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()} aria-label={c.name} className="m-auto max-h-[92vh] w-[min(68rem,94vw)] overflow-y-auto rounded-[28px] bg-white p-0 text-charcoal backdrop:bg-[rgb(59_42_48/0.55)]">
      <div className="grid gap-x-8 gap-y-6 p-5 sm:p-8 lg:grid-cols-2">
        <div>
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src(c)} alt={c.name} className="max-h-[70vh] w-full rounded-[18px] bg-shell object-contain" />
          ) : c.mime?.startsWith("video/") ? (
            <video src={src(c)} controls playsInline className="max-h-[70vh] w-full rounded-[18px] bg-ink" />
          ) : (
            <div className="overflow-hidden rounded-[18px]">
              <Face c={c} tint="bg-shell" />
            </div>
          )}
          {c.mime === "application/pdf" && (
            <a href={src(c)} target="_blank" rel="noreferrer" className="btn mt-4 no-underline">
              Open the PDF
            </a>
          )}
          {c.link && (
            <a href={c.link} target="_blank" rel="noreferrer noopener" className="btn mt-4 no-underline">
              Open the original
            </a>
          )}
          {colours.length > 0 && (
            <div className="mt-5">
              <h3 className="text-[1.3rem] font-medium text-ink">Its colours, and yours</h3>
              <ul className="mt-2 flex flex-wrap gap-3 text-[12.5px]">
                {colours.map((h) => (
                  <li key={h} className="w-24">
                    <span aria-hidden className="block h-12 rounded-[10px] ring-1 ring-inset ring-ink/10" style={{ background: h }} />
                    <span className="mt-1 block text-ink">{nearestBrand(h) ?? "Not in yours"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-[2rem] font-medium leading-tight text-ink">{c.name}</h2>
            <button type="button" className="btn shrink-0" onClick={() => box.current?.close()}>
              Close
            </button>
          </div>
          {canEdit ? (
            <>
              <button type="button" aria-pressed={Boolean(c.lead)} className={`btn ${c.lead ? "" : "btn-primary"}`} disabled={busy} onClick={() => send(() => changeConceptAction(c.id, { lead: !c.lead }))}>
                {c.lead ? "Stop leading with this" : "Make this a lead"}
              </button>
              <label className="block text-[14.5px] font-semibold text-ink">
                Name
                <input className="input mt-1" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <div>
                <p className="mb-2 text-[14.5px] font-semibold text-ink">What do you like?</p>
                <LikePicker value={likes} onChange={setLikes} />
              </div>
              <label className="block text-[14.5px] font-semibold text-ink">
                In your own words
                <textarea className="textarea mt-1" rows={3} maxLength={2000} value={why} onChange={(e) => setWhy(e.target.value)} />
              </label>
              <FeedFields value={feed} onChange={setFeed} />
              <div className="flex flex-wrap items-end gap-3">
                <label className="block text-[14.5px] font-semibold text-ink">
                  Board
                  <select className="select mt-1 block !w-auto" value={board} onChange={(e) => setBoard(e.target.value)}>
                    {[...new Set([...BOARDS, ...boards])].map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn btn-primary mb-1.5" disabled={busy} onClick={() => send(() => changeConceptAction(c.id, { name, why, likes, board, feed }))}>
                  Save
                </button>
                <button type="button" className="mb-1.5 min-h-[34px] cursor-pointer px-2 text-[14px] font-semibold text-ink underline underline-offset-4" disabled={busy} onClick={() => send(() => changeConceptAction(c.id, { hidden: true, lead: false }), onRemoved)}>
                  Remove
                </button>
              </div>
            </>
          ) : (
            c.why && <p className="text-[15px]">{c.why}</p>
          )}
          <p role="status" className="text-[14.5px] font-semibold text-ink">
            {problem}
          </p>
          <div className="border-t border-[rgb(188_0_7/0.2)] pt-5">
            <h3 className="mb-3 text-[1.5rem] font-medium text-ink">What it teaches SBF</h3>
            {c.lesson ? <LessonNotes c={c} /> : <p className="text-[14.5px]">Ask Ava what makes it work, how SBF could do it in its own way, and what to leave behind.</p>}
            {canEdit && ai && (
              <div className="mt-4">
                <button type="button" className="btn" disabled={busy} onClick={() => send(() => learnFromAction(c.id))}>
                  {busy ? "One moment" : c.lesson ? "Ask Ava again" : "Ask Ava"}
                </button>
                <p className="mt-2 text-[13px]">Uses a little AI credit. The picture goes to Anthropic so Ava can look at it.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
