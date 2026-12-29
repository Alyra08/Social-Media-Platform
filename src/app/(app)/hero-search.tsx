import { SearchPill } from "@/components/search-pill";

/** Welcome search: the shared search box, holding the greeting's question until something is typed (owner request, 28 Dec 2026). */
export function HeroSearch() {
  return (
    <SearchPill
      id="hero-q"
      label="Search the studio"
      placeholder="Search stories, posts, designs…"
      hint={
        <span className="text-[clamp(10.5px,2.9vw,15.5px)] sm:text-[17px] lg:text-[19px]">
          What are we making{" "}
          <span className="script ml-[0.12em] inline-block text-[1.35em] leading-none sm:ml-[0.2em] sm:text-[2.05em]" style={{ transform: "translateY(0.12em)" }}>
            today?
          </span>
        </span>
      }
      action="/search"
      className="mt-7 w-full max-w-5xl"
    />
  );
}
