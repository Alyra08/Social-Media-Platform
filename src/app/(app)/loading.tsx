/**
 * Shown only while a studio page takes a moment: white boxes with the studio's pink outline, in the shape of a page.
 * It waits a beat before it appears (studio.css), so quick pages open without a flash. A full screen tall, so the footer
 * doesn't show and then jump.
 */
export default function Loading() {
  return (
    <div className="page-wait min-h-screen space-y-8" role="status" aria-label="Loading">
      <div className="flex items-center gap-5">
        <div className="h-14 w-14 shrink-0 rounded-full bg-blush" />
        <div className="w-full space-y-3">
          <div className="h-3 w-32 rounded-[6px] bg-shell" />
          <div className="h-10 w-2/3 max-w-xl rounded-[10px] bg-shell" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-[22px] bg-white p-6">
            <div className="h-3 w-24 rounded-[6px] bg-blush" />
            <div className="h-5 w-11/12 rounded-[8px] bg-shell" />
            <div className="h-5 w-2/3 rounded-[8px] bg-shell" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
