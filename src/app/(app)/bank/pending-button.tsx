"use client";
import { useFormStatus } from "react-dom";

/** Submit button that shows it's working: drafting with the AI key can take a few minutes. */
export function PendingButton({ children, busy, className = "btn btn-primary" }: { children: React.ReactNode; busy: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-live="polite">
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> {busy}
        </>
      ) : (
        children
      )}
    </button>
  );
}
