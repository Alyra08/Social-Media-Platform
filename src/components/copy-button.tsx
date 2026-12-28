"use client";
import { useState } from "react";

/** Copies a line of text and says so. */
export function CopyButton({ text, children, className = "btn btn-sm", onCopied }: { text: string; children: React.ReactNode; className?: string; onCopied?: () => void }) {
  const [said, setSaid] = useState("");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setSaid("Copied");
          onCopied?.();
        } catch {
          setSaid("Couldn't copy");
        }
        setTimeout(() => setSaid(""), 2500);
      }}
    >
      <span aria-live="polite">{said || children}</span>
    </button>
  );
}
