/** One simple line icon per platform, shared by the website footer and the social calendar. */
export const SOCIALS: { key: string; label: string; icon: React.ReactNode }[] = [
  { key: "instagram", label: "Instagram", icon: (<><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r="0.9" fill="currentColor" stroke="none" /></>) },
  { key: "tiktok", label: "TikTok", icon: (<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.6 2.6 2.4 4.2 5 4.5" />) },
  { key: "facebook", label: "Facebook", icon: (<path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6H14v-6h2.5l.5-3.5h-3V8.6c0-.3.3-.6.6-.6z" />) },
  { key: "linkedin", label: "LinkedIn", icon: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.5 10.5V16M8.5 8v.01M12 16v-5.5M12 13c0-1.6 1-2.5 2.2-2.5 1.3 0 1.8.9 1.8 2.5V16" /></>) },
  { key: "youtube", label: "YouTube", icon: (<><rect x="3.5" y="6" width="17" height="12" rx="4" /><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" /></>) },
  { key: "pinterest", label: "Pinterest", icon: (<><circle cx="12" cy="12" r="8.5" /><path d="M11 9.5c2.5-1 5 .3 4.6 3-.3 2-2.4 3-3.9 2M12 11l-2 9" /></>) },
  { key: "threads", label: "Threads", icon: (<path d="M16.5 11.3c-.4-2.3-2-3.5-4.3-3.5-2.6 0-4.4 1.8-4.4 4.7 0 3 1.9 4.8 4.6 4.8 2.4 0 4.1-1.4 4.1-3.4 0-2.2-2-3.1-4.4-2.8-1.6.2-2.5 1-2.4 2 .1 1 1.1 1.5 2.3 1.4 2-.2 2.8-2 2.6-4.5" />) },
];

const MORE: Record<string, React.ReactNode> = {
  x: <path d="M5 5l14 14M19 5 5 19" />,
  bluesky: <path d="M12 11C10.500 8 7.500 5.500 5 5c-1 3 0 7.500 4 7.500-3 .5-3.500 3-1 5 2 1.500 3.500-1 4-3 .5 2 2 4.500 4 3 2.500-2 2-4.500-1-5 4 0 5-4.500 4-7.500-2.500.5-5.500 3-7 6z" />,
  newsletter: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>),
  community: <path d="M4 12a8 8 0 1 1 4 6.900L4 20l1.100-3.600A8 8 0 0 1 4 12z" />,
};

export const hasPlatformIcon = (platform: string) => platform in MORE || SOCIALS.some((s) => s.key === platform);

export function PlatformIcon({ platform, className = "h-4 w-4" }: { platform: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {SOCIALS.find((s) => s.key === platform)?.icon ?? MORE[platform] ?? <circle cx="12" cy="12" r="7" />}
    </svg>
  );
}
