import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { dashboard } from "@/lib/analytics-dashboard";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // no spreadsheet formula injection
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Analytics page as CSV: headline numbers, platforms, campaigns and website sources. */
export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorised", { status: 401 });
  const url = new URL(req.url);
  const days = [7, 30, 90].includes(Number(url.searchParams.get("days"))) ? Number(url.searchParams.get("days")) : 30;
  const d = await dashboard(await getDb(), { days, forceTest: url.searchParams.get("test") === "1" });
  const lines: string[] = [];
  const row = (...c: unknown[]) => lines.push(c.map(cell).join(","));
  row(`SBF analytics, last ${days} days`, d.mode === "test" ? "TEST DATA, not real results" : "");
  row();
  row("Metric", "Value", "Previous period");
  for (const k of d.kpis) row(k.label, k.value, k.prev ?? "");
  row();
  row("Platform", "Followers", "Net new", "Reach", "Engagements", "Engagement rate", "Posts", "Ad spend");
  for (const p of d.platformRows) row(p.platform, p.followers, p.net, p.reach, p.engagements, p.rate.toFixed(4), p.posts, p.spend.toFixed(2));
  if (d.paid) {
    row();
    row("Campaign", "Platform", "Spend", "Impressions", "Clicks", "CTR", "Results", "Cost per result", "Conversion value", "ROAS", "Leads");
    for (const c of d.paid.campaigns) row(c.name, c.platform, c.spend.toFixed(2), c.impressions, c.clicks, c.ctr.toFixed(4), c.conversions, c.cpa.toFixed(2), c.value.toFixed(2), c.roas.toFixed(2), c.leads);
  }
  if (d.web) {
    row();
    row("Website source", "Visits", "Engaged visits", "New visitors", "Key events");
    for (const s of d.web.bySource) row(s.source, s.sessions, s.engaged, s.newUsers, s.keyEvents);
  }
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="sbf-analytics-${days}d.csv"` } });
}
