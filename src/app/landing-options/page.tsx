import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { currentPhase, PHASES } from "@/lib/strategy-plan";

/* Eight front pages for the owner to choose from. Forms are for show only: the chosen one moves to /site with the real sign-up. */
export const metadata: Metadata = { title: "Eight landing pages", robots: { index: false } };
export const dynamic = "force-dynamic";

const NAMES = ["Rainbow", "Out loud", "The letter", "Open doors", "The question", "Take a seat", "Colour blocks", "Twelve questions"];

const PILLARS = [
  { name: "Strong", line: "We take a stand and hold it.", solid: "bg-signal", light: "bg-redmist" },
  { name: "Empowering", line: "Tools and permission, not lectures.", solid: "bg-gold", light: "bg-peachcream" },
  { name: "Progressive", line: "Forward on pay, health, work and equality.", solid: "bg-tangerine", light: "bg-peach" },
  { name: "Supportive", line: "Nobody does this alone.", solid: "bg-rose", light: "bg-candy" },
  { name: "Intelligent", line: "Substance over slogans.", solid: "bg-blush", light: "bg-shell" },
  { name: "Fierce", line: "Bold, a little sassy, always kind.", solid: "bg-hot", light: "bg-rosemist" },
];

const wrap = "mx-auto w-full max-w-6xl px-5 md:px-8";
const BTN = "inline-flex min-h-13 cursor-pointer items-center rounded-[14px] px-6 font-poster text-[1.3rem] uppercase leading-none no-underline transition-transform hover:-translate-y-0.5";
const RED = `${BTN} bg-signal text-white hover:text-white`;
const SOFT = `${BTN} bg-redmist text-signal hover:text-signal`;
const WHITE = `${BTN} bg-white text-signal hover:text-signal`;

function Head({ tone = "text-signal", className = "" }: { tone?: string; className?: string }) {
  return (
    <header className={`relative z-10 ${className}`}>
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6`}>
        <p className={`font-serif text-[1.5rem] font-semibold leading-none ${tone}`}>Simply Being Female</p>
        <nav aria-label="Website" className="flex gap-6 text-[14.5px] font-bold">
          {[
            ["Stories", "/site/articles"],
            ["Circles", "/site/events"],
            ["Sunday note", "#note"],
          ].map(([l, h]) => (
            <Link key={l} href={h} className={`no-underline hover:underline ${tone}`}>
              {l}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

function NoteForm({ button = RED, center = false }: { button?: string; center?: boolean }) {
  return (
    <div className={`mt-7 flex max-w-xl flex-col gap-3 sm:flex-row ${center ? "mx-auto" : ""}`}>
      <input type="email" aria-label="Your email" placeholder="Your email" className="min-h-13 min-w-0 flex-1 rounded-[14px] border border-ink/40 bg-white px-6 text-[16px] text-ink placeholder:text-ink/80" />
      <button type="button" className={`${button} justify-center whitespace-nowrap`}>
        Get the Sunday note
      </button>
    </div>
  );
}

function Foot({ className = "bg-white text-ink" }: { className?: string }) {
  return (
    <footer className={className}>
      <p className={`${wrap} py-10 font-serif text-[1.35rem] italic`}>Unapologetically fierce. Beautifully imperfect.</p>
    </footer>
  );
}

function Arch({ solid, light, className = "h-28" }: { solid: string; light: string; className?: string }) {
  return (
    <div aria-hidden className={`flex w-full items-end justify-center rounded-t-full ${light} ${className}`}>
      <div className={`h-[62%] w-[52%] rounded-t-full ${solid}`} />
    </div>
  );
}

/* 1. The brand arch as the whole welcome. */
function Rainbow() {
  const rings = ["bg-signal", "bg-hot", "bg-rose", "bg-blush", "bg-gold"];
  const inner = (
    <div className="flex min-h-[27rem] flex-col items-center justify-end rounded-t-full bg-white px-4 pb-12 pt-28 text-center sm:min-h-[34rem] sm:px-16 sm:pb-16">
      <h1 className="text-[clamp(2.5rem,6vw,4.9rem)] leading-[0.95]">
        Come as you are. <em>Leave louder.</em>
      </h1>
      <p className="mt-5 max-w-md text-[17px]">Honest talk about being a woman, with women who&apos;ve got your back.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <a href="#note" className={RED}>Get the Sunday note</a>
        <Link href="/site/events" className={SOFT}>See dates</Link>
      </div>
    </div>
  );
  return (
    <div className="bg-white">
      <Head />
      <main>
        <div className="mx-auto max-w-6xl px-3 pt-4 md:px-8">{rings.reduceRight((child, c) => <div key={c} className={`rounded-t-full px-[2.6%] pt-[2.6%] sm:px-[3.4%] sm:pt-[3.4%] ${c}`}>{child}</div>, inner)}</div>
        <section className={`${wrap} py-24`}>
          <h2 className="text-center text-[2.4rem] sm:text-[3.2rem]">What we <em>stand for</em>.</h2>
          <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-3 lg:gap-x-10">
            {PILLARS.map((p) => (
              <li key={p.name}>
                <Arch solid={p.solid} light={p.light} className="h-20 sm:h-32" />
                <h3 className="mt-5 text-[1.6rem] sm:text-[1.9rem]">{p.name}</h3>
                <p className="mt-1 text-[16px]">{p.line}</p>
              </li>
            ))}
          </ul>
        </section>
        <section id="note" className="bg-shell py-20 text-center">
          <div className={wrap}>
            <h2 className="text-[2.6rem] sm:text-[3.6rem]">One email a week. <em>No fluff.</em></h2>
            <NoteForm center />
          </div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

/* 2. Six poster words, six bands. */
function OutLoud() {
  const word = "font-poster uppercase leading-[0.92] text-[clamp(4rem,14.5vw,13rem)]";
  const bands = [
    { w: "Together.", bg: "bg-blush", c: "text-signal", t: "text-ink", line: "Small circles where you're expected back. We saved you a seat.", cta: "See dates", href: "/site/events", b: RED },
    { w: "Take up room.", bg: "bg-hot", c: "text-white", t: "text-white font-bold", line: "Stories about pay, bodies, friendship, work and rest, told straight.", cta: "Read the stories", href: "/site/articles", b: WHITE },
    { w: "Heard?", bg: "bg-gold", c: "text-signal", t: "text-ink", line: "One email every Sunday. The letter you'd write if you weren't being polite.", cta: "", href: "", b: RED },
  ];
  return (
    <div className="bg-signal">
      <Head tone="text-white" />
      <main>
        <section className="bg-signal pb-14 pt-10 text-white sm:pb-20 sm:pt-16">
          <div className={wrap}>
            <h1 className={`${word} text-white`}>
              Say it <br />
              <span className="text-blush">out loud.</span>
            </h1>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
              <p className="max-w-md text-[19px] leading-snug">A space for the unapologetically fierce, beautifully imperfect woman.</p>
              <a href="#note" className={WHITE}>Get the Sunday note</a>
            </div>
          </div>
        </section>
        {bands.map((b) => (
          <section key={b.w} id={b.cta ? undefined : "note"} className={`${b.bg} py-14 sm:py-20`}>
            <div className={wrap}>
              <h2 className={`${word} ${b.c}`}>{b.w}</h2>
              <div className="mt-7 flex flex-wrap items-center justify-between gap-6">
                <p className={`max-w-md text-[19px] leading-snug ${b.t}`}>{b.line}</p>
                {b.cta && <Link href={b.href} className={b.b}>{b.cta}</Link>}
              </div>
              {!b.cta && <NoteForm />}
            </div>
          </section>
        ))}
      </main>
      <Foot />
    </div>
  );
}

/* 3. Quiet: the page is a letter. */
function Letter() {
  return (
    <div className="bg-white">
      <Head />
      <main className="mx-auto max-w-[44rem] px-6 pb-24 pt-14 sm:pt-24">
        <p className="font-script text-[4.4rem] leading-none text-signal sm:text-[6rem]">Dear you,</p>
        <h1 className="mt-10 text-[clamp(2.5rem,6vw,4.4rem)] leading-[1.02] text-ink">
          You&apos;re not too much. <em>You were in small rooms.</em>
        </h1>
        <div className="mt-10 space-y-6 font-serif text-[1.55rem] font-medium leading-[1.4] text-ink">
          <p>Maybe it&apos;s the friendship that went quiet. The pay you didn&apos;t ask for. The list you keep in your head so nobody else has to.</p>
          <p>We talk about that here. Plainly, kindly, and with someone who&apos;s been there too.</p>
          <p>We saved you a seat. It&apos;s been warm for a while.</p>
        </div>
        <p className="mt-10 font-script text-[3rem] leading-none text-signal">Simply Being Female</p>
        <section id="note" className="mt-20 rounded-[32px] bg-shell p-8 sm:p-12">
          <h2 className="text-[2.2rem] sm:text-[2.8rem]">A letter like this, <em>every Sunday</em>.</h2>
          <p className="mt-3 text-[17px]">Unsubscribe whenever you like.</p>
          <NoteForm />
        </section>
        <p className="mt-14 flex flex-wrap gap-x-8 gap-y-3 text-[17px] font-bold">
          <Link href="/site/articles">Read the stories</Link>
          <Link href="/site/events">See the next circle</Link>
        </p>
      </main>
      <Foot />
    </div>
  );
}

/* 4. The confetti photograph over three open doors. */
function Doors() {
  const doors = [
    { t: "Read", d: "Stories that say the quiet part.", cta: "Read the stories", href: "/site/articles", solid: "bg-blush", light: "bg-shell" },
    { t: "Come along", d: "Small circles, online and in person.", cta: "See dates", href: "/site/events", solid: "bg-signal", light: "bg-redmist" },
    { t: "Stay close", d: "One honest email, every Sunday.", cta: "Get the Sunday note", href: "#note", solid: "bg-gold", light: "bg-peachcream" },
  ];
  return (
    <div className="bg-white">
      <div className="bg-[url('/images/hero-lipstick-2400.webp')] bg-[length:max(100%,60rem)_auto] bg-top bg-no-repeat pt-[max(22vw,17rem)]">
        <Head />
        <main className={`${wrap} pt-6`}>
          <div className="text-center">
            <h1 className="mx-auto max-w-4xl text-[clamp(2.8rem,7vw,6rem)] leading-[0.95]">
              Come in. <em>The door&apos;s open.</em>
            </h1>
            <p className="mx-auto mt-6 max-w-lg text-[18px]">A space for the unapologetically fierce, beautifully imperfect woman.</p>
          </div>
          <ul className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
            {doors.map((d) => (
              <li key={d.t}>
                <Link href={d.href} className="group block text-center text-ink no-underline">
                  <span aria-hidden className={`mx-auto flex h-64 max-w-[18rem] items-end justify-center rounded-t-full md:h-96 md:max-w-none ${d.light}`}>
                    <span className={`h-[72%] w-[56%] origin-bottom rounded-t-full transition-transform duration-300 group-hover:scale-y-110 motion-reduce:transform-none ${d.solid}`} />
                  </span>
                  <span className="mt-6 block font-serif text-[2.2rem] font-medium leading-none text-signal">{d.t}</span>
                  <span className="mt-3 block text-[16.5px]">{d.d}</span>
                  <span className="mt-3 block text-[15px] font-bold text-signal underline underline-offset-4">{d.cta}</span>
                </Link>
              </li>
            ))}
          </ul>
          <section id="note" className="py-24 text-center">
            <h2 className="text-[2.6rem] sm:text-[3.4rem]">You&apos;ll leave louder <em>than you arrived</em>.</h2>
            <NoteForm center />
          </section>
        </main>
      </div>
      <Foot className="bg-shell text-ink" />
    </div>
  );
}

/* 5. The page starts by asking, and listens. */
function Question() {
  const now = currentPhase(new Date());
  const i = PHASES.indexOf(now);
  const next = PHASES.slice(i + 1, i + 4);
  return (
    <div className="bg-blush">
      <Head />
      <main>
        <section className={`${wrap} grid gap-12 pb-20 pt-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:pb-28 lg:pt-20`}>
          <h1 className="text-[clamp(3rem,7.6vw,6.6rem)] leading-[0.93]">{now.question}</h1>
          <div className="rounded-[32px] bg-white p-6 sm:p-8">
            <label htmlFor="answer" className="font-serif text-[1.7rem] font-medium leading-tight text-ink">
              Tell us. Only we&apos;ll see it.
            </label>
            <textarea id="answer" rows={5} placeholder="Say as much or as little as you like" className="mt-4 w-full rounded-[22px] border border-ink/40 bg-white p-5 text-[16px] text-ink placeholder:text-ink/80" />
            <button type="button" className={`${RED} mt-3 w-full justify-center`}>
              Send it privately
            </button>
            <p className="mt-4 text-[14.5px] text-ink">
              In danger now? Call 000. For support in Australia, call 1800RESPECT on <a href="tel:1800737732">1800 737 732</a>.
            </p>
          </div>
        </section>
        <section className="bg-white py-20">
          <div className={wrap}>
            <h2 className="text-[2.4rem] sm:text-[3.2rem]">One real issue a month. <em>Nobody faces it alone.</em></h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {next.map((p, n) => (
                <li key={p.key}>
                  <span aria-hidden className={`block h-3 rounded-full ${["bg-hot", "bg-rose", "bg-gold"][n]}`} />
                  <span className="mt-5 block text-[15px] font-bold text-ink">{p.month}</span>
                  <span className="mt-1 block font-serif text-[1.8rem] font-medium leading-[1.1] text-ink">{p.question}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="note" className="bg-signal py-20 text-white">
          <div className={wrap}>
            <h2 className="text-[2.4rem] text-white sm:text-[3.4rem]">Read what we heard, <em className="text-blush!">every Sunday</em>.</h2>
            <NoteForm button={`${BTN} bg-blush text-signal hover:text-signal`} />
          </div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

/* 6. A round table seen from above, with one empty seat. */
function Seat() {
  const seats = ["bg-signal", "bg-blush", "bg-hot", "bg-rose", "bg-redmist", "bg-tangerine", "bg-rosemist"];
  const at = (n: number) => {
    const a = (n / 8) * 2 * Math.PI - Math.PI / 4;
    return { left: `${(50 + 40 * Math.cos(a)).toFixed(3)}%`, top: `${(50 + 40 * Math.sin(a)).toFixed(3)}%` };
  };
  return (
    <div className="bg-white">
      <Head />
      <main>
        <section className={`${wrap} grid items-center gap-8 pb-20 pt-6 lg:grid-cols-2 lg:pt-10`}>
          <div>
            <h1 className="text-[clamp(3rem,6.6vw,5.8rem)] leading-[0.94]">
              We saved you <em className="whitespace-nowrap">a seat</em>.
            </h1>
            <p className="mt-6 max-w-md text-[19px] leading-snug">It&apos;s been warm for a while. Come and talk about the things you usually say are fine.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/site/events" className={RED}>Join the circle</Link>
              <a href="#note" className={SOFT}>Get the Sunday note</a>
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[36rem]" aria-hidden>
            <div className="absolute inset-[24%] rounded-full bg-shell" />
            <span className="absolute left-[78.284%] top-[21.716%] flex aspect-square w-[21%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gold font-serif text-[clamp(1.2rem,2.2vw,1.8rem)] font-medium italic text-ink">Yours</span>
            {seats.map((c, n) => (
              <span key={c} style={at(n + 1)} className={`absolute aspect-square w-[21%] -translate-x-1/2 -translate-y-1/2 rounded-full ${c}`} />
            ))}
          </div>
        </section>
        <section className="bg-shell py-20">
          <div className={wrap}>
            <h2 className="text-[2.4rem] sm:text-[3.2rem]">What happens <em>in a circle</em>.</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {[
                ["You come as you are", "Camera off, cup of tea, hair unwashed. All welcome."],
                ["We ask one honest question", "Answer it, or just listen. Nobody gets put on the spot."],
                ["You're expected back", "We remember your name, and we save your place."],
              ].map(([t, d]) => (
                <li key={t}>
                  <h3 className="text-[1.8rem] leading-[1.1]">{t}</h3>
                  <p className="mt-2 text-[16.5px]">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="note" className={`${wrap} py-20`}>
          <h2 className="text-[2.4rem] sm:text-[3.2rem]">Not ready to sit down? <em>Read along.</em></h2>
          <NoteForm />
        </section>
      </main>
      <Foot />
    </div>
  );
}

/* 7. The brand guide's colour pairs, used as architecture. */
function Blocks() {
  const row = "grid md:min-h-[24rem] md:grid-cols-2";
  const half = "flex flex-col justify-center p-8 sm:p-12 lg:p-16";
  const big = "font-poster uppercase leading-[0.95] text-[clamp(3.4rem,8.4vw,8rem)]";
  return (
    <div className="bg-white">
      <Head />
      <main className="mx-auto max-w-[90rem] space-y-4 px-3 md:space-y-6 md:px-6">
        <section className={`${row} overflow-hidden rounded-[32px] md:min-h-[34rem]`}>
          <div className={`${half} bg-signal`}>
            <p className={`${big} text-white`}>Out <br />loud.</p>
          </div>
          <div className={`${half} bg-redmist`}>
            <h1 className="text-[clamp(2.5rem,4.6vw,4.2rem)] leading-[0.98]">Honest conversations about being a woman, <em>without the judgement</em>.</h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#note" className={RED}>Get the Sunday note</a>
            </div>
          </div>
        </section>
        <section className={`${row} overflow-hidden rounded-[32px]`}>
          <div className={`${half} bg-shell md:order-1`}>
            <h2 className="text-[2.2rem] leading-[1.02] text-ink sm:text-[3rem]">Small circles where you&apos;re expected back.</h2>
            <p className="mt-7"><Link href="/site/events" className={RED}>See dates</Link></p>
          </div>
          <div className={`${half} order-first bg-blush md:order-2`}>
            <p className={`${big} text-signal`}>Together.</p>
          </div>
        </section>
        <section className={`${row} overflow-hidden rounded-[32px]`}>
          <div className={`${half} bg-hot`}>
            <p className={`${big} text-white`}>Take up room.</p>
          </div>
          <div className={`${half} bg-rosemist`}>
            <h2 className="text-[2.2rem] leading-[1.02] text-ink sm:text-[3rem]">Stories on pay, bodies, friendship, work and rest.</h2>
            <p className="mt-7"><Link href="/site/articles" className={RED}>Read the stories</Link></p>
          </div>
        </section>
        <section id="note" className={`${row} overflow-hidden rounded-[32px]`}>
          <div className={`${half} bg-peachcream md:order-1`}>
            <h2 className="text-[2.2rem] leading-[1.02] text-ink sm:text-[3rem]">One email a week. <em>No fluff.</em></h2>
            <NoteForm />
          </div>
          <div className={`${half} order-first bg-gold md:order-2`}>
            <p className={`${big} text-signal`}>Heard?</p>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

/* 8. A contents page of real questions; each row fills with colour. */
function Index() {
  const fill = ["hover:bg-redmist", "hover:bg-shell", "hover:bg-rosemist", "hover:bg-candy", "hover:bg-peach", "hover:bg-peachcream"];
  const dot = ["bg-signal", "bg-blush", "bg-hot", "bg-rose", "bg-tangerine", "bg-gold"];
  return (
    <div className="bg-white">
      <Head />
      <main>
        <section className={`${wrap} pb-14 pt-12 sm:pt-20`}>
          <h1 className="max-w-4xl text-[clamp(2.8rem,7vw,6rem)] leading-[0.94]">
            Twelve things women <em>don&apos;t say out loud</em>.
          </h1>
          <p className="mt-6 max-w-lg text-[19px] leading-snug">One question a month. We answer it together, in stories, circles and a letter on Sundays.</p>
        </section>
        <ol className="border-t border-signal/25">
          {PHASES.map((p, n) => (
            <li key={p.key} className={`border-b border-signal/25 transition-colors ${fill[n % 6]}`}>
              <a href="#note" className={`${wrap} grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-5 gap-y-1 py-6 text-ink no-underline md:grid-cols-[1.25rem_8rem_minmax(0,1fr)] md:py-7`}>
                <span aria-hidden className={`h-4 w-4 self-center rounded-full ${dot[n % 6]}`} />
                <span className="text-[15px] font-bold">{p.month}</span>
                <span className="col-start-2 font-serif text-[1.75rem] font-medium leading-[1.08] md:col-start-3 md:text-[2.7rem]">{p.question}</span>
              </a>
            </li>
          ))}
        </ol>
        <section id="note" className="mt-24 bg-signal py-20 text-white">
          <div className={wrap}>
            <h2 className="text-[2.6rem] text-white sm:text-[3.8rem]">Which one is <em className="text-blush!">yours</em>?</h2>
            <p className="mt-3 max-w-lg text-[18px]">We&apos;ll write to you every Sunday, so you&apos;re there when we get to it.</p>
            <NoteForm button={`${BTN} bg-blush text-signal hover:text-signal`} />
          </div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

const VIEWS = [Rainbow, OutLoud, Letter, Doors, Question, Seat, Blocks, Index];

export default async function LandingOptions({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  await requireUser("viewer");
  const n = Math.min(8, Math.max(1, Number((await searchParams).v) || 1));
  const View = VIEWS[n - 1];
  return (
    <div className="[&_h1]:text-balance [&_h2]:text-balance [&_main_p]:text-pretty">
      <nav aria-label="Landing page versions" className="sticky top-0 z-50 flex gap-1.5 overflow-x-auto bg-ink px-3 py-2">
        {NAMES.map((name, i) => (
          <Link key={name} href={`/landing-options?v=${i + 1}`} aria-current={i + 1 === n ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-[14px] px-4 text-[14px] font-bold no-underline ${i + 1 === n ? "bg-white text-ink" : "text-white hover:bg-white/15 hover:text-white"}`}>
            {i + 1}. {name}
          </Link>
        ))}
      </nav>
      <View />
    </div>
  );
}
