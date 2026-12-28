import { PORTRAITS } from "@/lib/portraits";

/** A round photo of someone, or their initials when there's no photo the studio is free to use. */
export function Portrait({ id, name, tone = "bg-blush text-deepred", className = "h-20 w-20" }: { id: string; name: string; tone?: string; className?: string }) {
  if (PORTRAITS[id])
    // eslint-disable-next-line @next/next/no-img-element -- already the right size
    return <img src={`/images/people/${id}.webp`} alt={name} width={80} height={80} loading="lazy" className={`${className} shrink-0 rounded-full bg-blush object-cover`} />;
  return (
    <span aria-hidden className={`${className} flex shrink-0 items-center justify-center rounded-full font-serif text-[1.6rem] font-medium ${tone}`}>
      {name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}

/** Who took each photo, and the licence it came under. The licences ask for this. */
export function PhotoCredits({ people }: { people: { id: string; name: string }[] }) {
  const shown = people.filter((p) => PORTRAITS[p.id]);
  if (!shown.length) return null;
  return (
    <details className="mt-4 text-[13px]">
      <summary className="inline-flex min-h-10 cursor-pointer items-center font-semibold text-ink underline underline-offset-4">Photo credits</summary>
      <p className="mt-1 max-w-3xl leading-relaxed">
        {shown.map((p) => (
          <span key={p.id}>
            <a href={PORTRAITS[p.id].from} target="_blank" rel="noreferrer noopener" className="text-ink underline underline-offset-4">
              {p.name}
            </a>
            : {PORTRAITS[p.id].by}, {PORTRAITS[p.id].licence}.{" "}
          </span>
        ))}
        Cropped, from Wikimedia Commons. For this studio only, not for posts.
      </p>
    </details>
  );
}
