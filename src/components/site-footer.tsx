import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/brand/brief";
import { SOCIALS } from "@/components/platform-icon";
import { FIXED_TAGLINE } from "@/lib/brand/tokens";

/**
 * Public website footer in the brand palette: Lipstick Red field (owner request, 25 Dec 2026), big serif call to action with a Sunshine italic,
 * white primary button, then contact, link columns and socials. Contact and social details come from
 * Settings → Website footer; anything left empty is not shown (nothing is invented).
 */


function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const linkCls = "text-[14.5px] text-white/95 no-underline transition-colors hover:text-white hover:underline hover:underline-offset-4";

export function SiteFooter({ footer }: { footer: Record<string, string> }) {
  const headline = footer.headline || "Come as you are. Leave louder.";
  const emphasis = footer.emphasis && headline.includes(footer.emphasis) ? footer.emphasis : "";
  const [before, after] = emphasis ? headline.split(emphasis) : [headline, ""];
  const socials = SOCIALS.filter((s) => footer[s.key]);
  const categories = Object.entries(CATEGORY_LABELS).slice(0, 4);

  return (
    <footer className="relative mt-6 bg-signal text-white [&_:focus-visible]:outline-white">
      <div className="scallop" aria-hidden />
      {/* Call to action */}
      <div className="mx-auto max-w-4xl px-4 pb-14 pt-16 text-center md:px-6 md:pt-20">
        <h2 className="text-[2.3rem] font-medium leading-[1.05] text-white sm:text-5xl">
          {before}
          {emphasis && <em className="text-gold">{emphasis}</em>}
          {after}
        </h2>
        {footer.subline && <p className="mx-auto mt-4 max-w-xl text-[16px] text-white/95">{footer.subline}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/site/newsletter" className="btn border-white bg-white text-deepred hover:border-ink hover:bg-ink hover:text-white">
            Get the Sunday note
          </Link>
          <Link href="/site/events" className="btn border-white/70 text-white hover:border-white hover:bg-white hover:text-deepred">
            See the next circle
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="h-px bg-white/35" aria-hidden />
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
          {/* Contact */}
          {(footer.location || footer.email) && (
          <div>
            <p className="label mb-4 text-white">Contact</p>
            <ul className="space-y-2.5">
              {footer.location && (
                <li className="flex items-start gap-2.5 text-[14.5px] text-white/95">
                  <Svg>
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                    <circle cx="12" cy="10" r="2.3" />
                  </Svg>
                  {footer.location}
                </li>
              )}
              {footer.email && (
                <li>
                  <a href={`mailto:${footer.email}`} className={`${linkCls} flex items-center gap-2.5`}>
                    <Svg>
                      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
                      <path d="m4 7 8 6 8-6" />
                    </Svg>
                    {footer.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
          )}

          {/* Read */}
          <nav aria-label="Read">
            <p className="label mb-4 text-white">Read</p>
            <ul className="space-y-2.5">
              <li>
                <Link href="/site/articles" className={linkCls}>
                  All stories
                </Link>
              </li>
              {categories.map(([k, v]) => (
                <li key={k}>
                  <Link href={`/site/articles?category=${k}`} className={linkCls}>
                    {v.split(",")[0].split(" and ")[0]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Join in */}
          <nav aria-label="Join in">
            <p className="label mb-4 text-white">Join in</p>
            <ul className="space-y-2.5">
              <li>
                <Link href="/site/events" className={linkCls}>
                  Circles and events
                </Link>
              </li>
              <li>
                <Link href="/site/newsletter" className={linkCls}>
                  The Sunday note
                </Link>
              </li>
              <li>
                <Link href="/site" className={linkCls}>
                  Home
                </Link>
              </li>
            </ul>
          </nav>

          {/* Socials */}
          {socials.length > 0 && (
            <nav aria-label="Socials">
              <p className="label mb-4 text-white">Socials</p>
              <ul className="space-y-2.5">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a href={footer[s.key]} target="_blank" rel="noopener noreferrer" className={`${linkCls} flex items-center gap-2.5`}>
                      <Svg>{s.icon}</Svg>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/35 py-6 text-[13px] text-white/90">
          <p>
            © {new Date().getFullYear()} Simply Being Female ·{" "}
            <Link href="/site/privacy" className="text-white/90 underline-offset-4 hover:text-white hover:underline">
              Privacy
            </Link>
          </p>
          <p>{footer.subline ? "Made with care in Australia." : FIXED_TAGLINE}</p>
        </div>
      </div>
    </footer>
  );
}
