"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Coming back to the Overview after a minute away brings its numbers up to date, with no reload. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const fresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
      last = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", fresh);
    window.addEventListener("focus", fresh);
    return () => {
      document.removeEventListener("visibilitychange", fresh);
      window.removeEventListener("focus", fresh);
    };
  }, [router]);
  return null;
}
