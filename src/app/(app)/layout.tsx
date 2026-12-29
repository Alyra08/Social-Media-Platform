import "./studio.css";
import { CardLight } from "@/components/card-light";
import { PageConfetti } from "@/components/page-confetti";
import Link from "next/link";
import { after } from "next/server";
import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { articles, interactions, notifications, posts, stories } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { Nav } from "@/components/nav";
import { FlashToast } from "@/components/flash-toast";
import { CommandMenu } from "@/components/command-menu";
import { Icon } from "./overview-ui";
import { Wordmark } from "@/components/ui";
import { StudioFooter } from "@/components/studio-footer";
import { DEFAULT_SETTINGS, getSetting } from "@/lib/system";
import { logoutAction } from "./actions";
import { nowMs } from "@/lib/time";
import { alignmentDue } from "@/lib/alignment";
import { catchUp, runJob } from "@/lib/jobs";

async function count(q: Promise<{ n: number }[]>) {
  return (await q)[0]?.n ?? 0;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const db = await getDb();
  await ensureSeed(db);
  const user = await requireUser();
  // The daily check is missed when the computer is asleep at 6:45, so opening the studio catches it up, once a day.
  if (await alignmentDue(db)) after(() => runJob(db, "alignment:daily"));
  after(() => catchUp(db).catch(() => {}));
  const n = sql<number>`count(*)::int`;
  const [news, content, design, publishing, inbox, unread, website] = await Promise.all([
    count(db.select({ n }).from(stories).where(eq(stories.status, "pending"))),
    count(db.select({ n }).from(posts).where(inArray(posts.status, ["awaiting_content", "revision_requested"]))),
    count(db.select({ n }).from(posts).where(eq(posts.status, "awaiting_design"))),
    count(db.select({ n }).from(posts).where(inArray(posts.status, ["manual_required", "failed"]))),
    count(db.select({ n }).from(interactions).where(inArray(interactions.status, ["new", "drafted"]))),
    count(db.select({ n }).from(notifications).where(eq(notifications.read, false))),
    count(db.select({ n }).from(articles).where(eq(articles.status, "ready"))),
  ]);

  return (
    <div className="studio relative isolate min-h-screen overflow-x-clip">
      <CardLight />
      {/* Sidebar beside the page: icon rail on narrow screens, full sidebar from tablet width (768px). */}
      <div className="mx-auto flex max-w-[1500px] flex-row gap-3 px-2 py-3 sm:gap-4 sm:px-3 md:gap-5 md:px-5 md:py-5 lg:gap-6 lg:px-6">
        <aside className="no-scrollbar sticky top-3 h-[calc(100vh-1.5rem)] w-14 shrink-0 overflow-y-auto rounded-[22px] border border-[rgb(188_0_7/0.2)] bg-white px-1 py-3 md:top-5 md:h-[calc(100vh-2.5rem)] md:w-56 md:rounded-[28px] md:px-2 md:py-6 lg:w-64 lg:px-3">
          <div>
            <Link href="/" className="mb-3 block text-center no-underline md:mb-6 md:px-4 md:text-left" aria-label="Studio home">
              <Wordmark />
              <span className="font-serif text-[1.7rem] font-[550] leading-none text-signal md:text-[2.4rem]">
                <span className="md:hidden">S</span>
                <span className="hidden md:inline">Studio</span>
                <span className="text-hot">.</span>
              </span>
            </Link>
            <Nav
              badges={{ news, content, design, publishing, inbox, website }}
              railFooter={
                <div className="mt-2 flex flex-col items-center gap-1 border-t border-[rgb(188_0_7/0.2)] pt-2">
                  <Link href="/notifications" title="Notifications" aria-label={`Notifications, ${unread} unread`} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-shell text-deepred no-underline hover:ring-1 hover:ring-inset hover:ring-deepred">
                    <Icon name="bell" className="h-[23px] w-[23px]" />
                    {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-signal text-[10px] font-bold text-white ring-2 ring-white">{unread}</span>}
                  </Link>
                  <form action={logoutAction}>
                    <button title="Sign out" aria-label="Sign out" className="flex h-10 w-10 items-center justify-center rounded-full bg-shell text-deepred hover:ring-1 hover:ring-inset hover:ring-deepred">
                      <Icon name="logout" className="h-[23px] w-[23px]" />
                    </button>
                  </form>
                </div>
              }
              footer={
                <div className="mt-6 space-y-0.5 border-t border-[rgb(188_0_7/0.2)] pt-4">
                  <Link href="/notifications" className="group flex min-h-[38px] items-center justify-between gap-2 rounded-[14px] px-3.5 text-[14px] font-medium text-ink no-underline hover:bg-shell" aria-label={`Notifications, ${unread} unread`}>
                    <span className="flex items-center gap-2.5">
                      <span className="-ml-1.5 flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-shell text-deepred">
                        <Icon name="bell" className="h-[19px] w-[19px]" />
                      </span>
                      Notifications
                    </span>
                    {unread > 0 && <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-shell px-1.5 text-[11.5px] font-bold tracking-normal text-deepred">{unread}</span>}
                  </Link>
                  <form action={logoutAction}>
                    <button className="group flex min-h-[38px] w-full items-center gap-2.5 rounded-[14px] px-3.5 text-left text-[14px] font-medium text-ink hover:bg-shell" title={user.email}>
                      <span className="-ml-1.5 flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-shell text-deepred">
                        <Icon name="logout" className="h-[19px] w-[19px]" />
                      </span>
                      Sign out
                    </button>
                  </form>
                </div>
              }
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <CommandMenu />
          <main id="main">
            <PageConfetti />
            {children}
          </main>
          <StudioFooter details={{ ...DEFAULT_SETTINGS.siteFooter, ...(await getSetting(db, "siteFooter")) }} year={new Date(nowMs()).getFullYear()} />
        </div>
      </div>
      <FlashToast tick={String(nowMs())} />
    </div>
  );
}
