import Link from "next/link";

/**
 * Studio footer, on a Lipstick Red field (owner request, 25 Dec 2026) with a
 * scalloped top edge, a closing call to action (Sunshine italic, one white primary button), then contact,
 * three columns of studio links and the SBF socials. Contact and social links come from
 * Settings → Website footer; anything left empty is not shown (nothing is invented).
 */

const SOCIALS: { key: string; label: string; icon: React.ReactNode }[] = [
  { key: "instagram", label: "Instagram", icon: (<><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r="0.9" fill="currentColor" stroke="none" /></>) },
  { key: "tiktok", label: "TikTok", icon: (<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.6 2.6 2.4 4.2 5 4.5" />) },
  { key: "facebook", label: "Facebook", icon: (<path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6H14v-6h2.5l.5-3.5h-3V8.6c0-.3.3-.6.6-.6z" />) },
  { key: "linkedin", label: "LinkedIn", icon: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.5 10.5V16M8.5 8v.01M12 16v-5.5M12 13c0-1.6 1-2.5 2.2-2.5 1.3 0 1.8.9 1.8 2.5V16" /></>) },
  { key: "youtube", label: "YouTube", icon: (<><rect x="3.5" y="6" width="17" height="12" rx="4" /><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" /></>) },
  { key: "pinterest", label: "Pinterest", icon: (<><circle cx="12" cy="12" r="8.5" /><path d="M11 9.5c2.5-1 5 .3 4.6 3-.3 2-2.4 3-3.9 2M12 11l-2 9" /></>) },
  { key: "threads", label: "Threads", icon: (<path d="M16.5 11.3c-.4-2.3-2-3.5-4.3-3.5-2.6 0-4.4 1.8-4.4 4.7 0 3 1.9 4.8 4.6 4.8 2.4 0 4.1-1.4 4.1-3.4 0-2.2-2-3.1-4.4-2.8-1.6.2-2.5 1-2.4 2 .1 1 1.1 1.5 2.3 1.4 2-.2 2.8-2 2.6-4.5" />) },
];

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Create", links: [["/create", "Design studio"], ["/bank", "Content bank"], ["/reels", "Reels and Stories"], ["/library", "Library"], ["/content", "Content approval"], ["/design", "Design approval"], ["/brand", "Brand library"]] },
  { title: "Publish and grow", links: [["/planner", "Planner"], ["/publishing", "Publishing"], ["/profile", "Your profile"], ["/inbox", "Community inbox"], ["/analytics", "Analytics"], ["/website", "Website"]] },
  { title: "Set up", links: [["/integrations", "Integrations"], ["/settings", "Settings and automation"], ["/settings#keys", "Keys and connections"], ["/notifications", "Notifications"], ["/site", "View the public website"]] },
];

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const linkCls = "text-[14.5px] text-white/95 no-underline transition-colors hover:text-white hover:underline hover:underline-offset-4";

export function StudioFooter({ details, year }: { details: Record<string, string>; year: number }) {
  const socials = SOCIALS.filter((s) => details[s.key]);
  return (
    <footer className="relative mt-24 rounded-b-[32px] bg-signal text-white [&_:focus-visible]:outline-white">
      <div className="scallop" aria-hidden />
      {/* Closing call to action */}
      <div className="mx-auto max-w-3xl px-6 pb-12 pt-14 text-center md:pt-16">
        <h2 className="text-[2.2rem] font-medium leading-[1.05] text-white sm:text-[2.8rem]">
          Let&apos;s make something <em className="text-blush">worth sharing</em>
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[16px] text-white/95">One idea, every platform, in your voice. Nothing goes out until you say so.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/create" className="btn border-blush bg-blush text-deepred hover:border-white hover:bg-white hover:text-deepred">
            Create a post
          </Link>
          <Link href="/planner" className="btn border-white/70 text-white hover:border-white hover:bg-white hover:text-deepred">
            Open the planner
          </Link>
        </div>
      </div>

      <div className="px-6 md:px-10">
        <div className="h-px bg-white/35" aria-hidden />
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
          {/* Contact */}
          <div>
            <p className="label mb-4 text-white">Contact</p>
            <ul className="space-y-2.5">
              {details.location && (
                <li className="flex items-start gap-2.5 text-[14.5px] text-white/95">
                  <Svg>
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                    <circle cx="12" cy="10" r="2.3" />
                  </Svg>
                  {details.location}
                </li>
              )}
              {details.email && (
                <li>
                  <a href={`mailto:${details.email}`} className={`${linkCls} flex items-center gap-2.5`}>
                    <Svg>
                      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
                      <path d="m4 7 8 6 8-6" />
                    </Svg>
                    {details.email}
                  </a>
                </li>
              )}
              {!details.location && !details.email && (
                <li className="text-[13.5px] text-white/90">
                  Add your contact details and socials in{" "}
                  <Link href="/settings#footer" className="text-white underline underline-offset-4">
                    Settings › Website footer
                  </Link>
                  .
                </li>
              )}
            </ul>
          </div>

          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="label mb-4 text-white">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className={linkCls}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {socials.length > 0 && (
            <nav aria-label="SBF socials">
              <p className="label mb-4 text-white">Socials</p>
              <ul className="space-y-2.5">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a href={details[s.key]} target="_blank" rel="noopener noreferrer" className={`${linkCls} flex items-center gap-2.5`}>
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
          <p>© {year} Simply Being Female · Studio</p>
          <p>Unapologetically fierce. Beautifully imperfect.</p>
        </div>
      </div>
    </footer>
  );
}
