import { SearchPill } from "@/components/search-pill";

/** Welcome search: the shared search box, holding the greeting's question until something is typed (owner request, 28 Dec 2026). */
export function HeroSearch() {
  return (
    <SearchPill
      id="hero-q"
      label="Search the studio"
      placeholder="Search stories, posts, designs…"
      hint={
        <span className="text-[clamp(11px,3.4vw,14px)] sm:text-[17px]">
          What are we making{" "}
          <span className="script inline-block text-[1.7em] leading-none" style={{ transform: "translateY(0.12em)" }}>
            today?
          </span>
        </span>
      }
      action="/search"
      className="mt-7 max-w-xl"
    />
  );
}
