import { SearchPill } from "@/components/search-pill";

/** Welcome search: the shared pill search, sized for the banner. */
export function HeroSearch() {
  return <SearchPill id="hero-q" label="Search the studio" placeholder="Search stories, posts, designs…" action="/search" className="mt-6 max-w-xl" />;
}
