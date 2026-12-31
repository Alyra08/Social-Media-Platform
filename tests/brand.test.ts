import fs from "node:fs";
import { describe, it, expect } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { textOnColourViolation, contrastRatio, colours, lights } from "@/lib/brand/tokens";
import { extractSignals } from "@/lib/learning";
import { applyVisualSignals } from "@/lib/design/engine";
import { renderDesignSvg } from "@/lib/design/render";
import type { DesignParams } from "@/db/schema";

describe("brand copy checker", () => {
  it("passes on-brand copy", () => {
    const issues = checkBrandCopy({ hook: "They said too much. Turns out they miscounted.", caption: "Who taught you to ask for less? ✦", callToAction: "Join the circle" });
    expect(issues.filter((i) => i.severity === "block")).toEqual([]);
  });
  it("blocks emoji, exclamation marks, avoid-list and war words", () => {
    const rules = checkBrandCopy({ caption: "Unlock your inner queen 💪 and win the battle!" }).map((i) => i.rule);
    expect(rules).toEqual(expect.arrayContaining(["no-emoji", "no-exclamation", "avoid-word", "no-war-language"]));
  });
  it("blocks vague CTAs and rewritten taglines", () => {
    const rules = checkBrandCopy({ caption: "Unapologetically fierce and fabulous.", callToAction: "Click here" }).map((i) => i.rule);
    expect(rules).toEqual(expect.arrayContaining(["cta", "fixed-tagline"]));
  });
  it("allows the fixed tagline verbatim", () => {
    expect(checkBrandCopy({ caption: "Unapologetically fierce. Beautifully imperfect." }).filter((i) => i.rule === "fixed-tagline")).toEqual([]);
  });
  it("allows figures only when backed by a verified source", () => {
    expect(checkBrandCopy({ caption: "The gap is 21.7% nationally." }).some((i) => i.rule === "unverified-figure")).toBe(true);
    expect(checkBrandCopy({ caption: "The gap is 21.7% nationally.", sourcedStatements: ["Total remuneration gap of 21.7%"] }).some((i) => i.rule === "unverified-figure")).toBe(false);
  });
  it("warns on American spelling", () => {
    expect(checkBrandCopy({ caption: "My favorite color." }).some((i) => i.rule === "british-spelling")).toBe(true);
  });
});

describe("colour rules", () => {
  it("enforces text-on-colour rules from the brief", () => {
    expect(textOnColourViolation("rose", "white", { sizePx: 40 })).toMatch(/Deep Ink/);
    expect(textOnColourViolation("sunshine", "deepInk", { sizePx: 14 })).toBeNull();
    // Lipstick palette: Vermilion and Fierce Pink take large white text only.
    expect(textOnColourViolation("tangerine", "white", { sizePx: 40 })).toBeNull();
    expect(textOnColourViolation("tangerine", "white", { sizePx: 14 })).toMatch(/pill/);
    expect(textOnColourViolation("signal", "white", { sizePx: 14 })).toBeNull();
    expect(textOnColourViolation("signal", "charcoal", { sizePx: 40 })).toMatch(/white/);
    expect(textOnColourViolation("hot", "white", { sizePx: 14 })).toMatch(/pill/);
    expect(textOnColourViolation("signal", "white", { sizePx: 30 })).toBeNull();
    expect(textOnColourViolation("blush", "charcoal", { sizePx: 17 })).toBeNull();
    expect(contrastRatio(colours.deepRed, colours.white)).toBeGreaterThan(4.5);
    expect(contrastRatio(colours.blushDeep, colours.blush)).toBeGreaterThan(4.5);
  });
  it("keeps body text readable on every light tone", () => {
    for (const bg of lights) for (const text of ["charcoal", "deepInk"] as const) expect(textOnColourViolation(bg, text, { sizePx: 17 }), `${text} on ${bg}`).toBeNull();
  });
  it("matches the owner's tokens in brand-tokens.css", () => {
    const css = fs.readFileSync("src/app/brand-tokens.css", "utf8");
    const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-F]{6});`, "i").exec(css)?.[1].toUpperCase();
    const pairs: [keyof typeof colours, string][] = [
      ["signal", "lipstick-red"], ["deepRed", "lipstick-red"], ["blush", "poster-pink"], ["hot", "fierce-pink"], ["rose", "coral"], ["tangerine", "vermilion"], ["sunshine", "sunshine"],
      ["redMist", "lipstick-red-light"], ["shell", "poster-pink-light"], ["roseMist", "fierce-pink-light"], ["candy", "coral-light"], ["peach", "vermilion-light"], ["peachCream", "sunshine-light"],
      ["deepInk", "deep-ink"], ["blushDeep", "poster-pink-deep"], ["charcoal", "charcoal"], ["white", "white"],
    ];
    expect(pairs.map(([k]) => k).sort()).toEqual(Object.keys(colours).sort());
    for (const [key, name] of pairs) expect(colours[key], name).toBe(token(name));
  });
});

describe("only brand colours", () => {
  it("uses no colour outside the brand palette anywhere in the app", () => {
    const allowed = new Set(Object.values(colours).map((c) => c.toUpperCase()));
    const rgb = new Set([...allowed].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ")));
    const long = (h: string) => (h.length === 4 ? `#${[...h.slice(1)].map((c) => c + c).join("")}` : h).toUpperCase();
    const strays: string[] = [];
    for (const file of fs.readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx?|css|svg)$/.test(f))) {
      // "#000" is the opaque stop of an image mask, not a visible colour.
      const text = fs.readFileSync(`src/${file}`, "utf8").replace(/linear-gradient\(to[ _]bottom,[ _]?#000/g, "");
      for (const [hex] of text.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})(?![\w-])/gi)) if (!allowed.has(long(hex))) strays.push(`${file} ${hex}`);
      for (const m of text.matchAll(/rgba?\((\d+)[ ,_]+(\d+)[ ,_]+(\d+)/g)) if (!rgb.has(m.slice(1, 4).join(" "))) strays.push(`${file} ${m[0]}`);
      for (const [cls] of text.matchAll(/\b(?:bg|text|border|ring|fill|stroke)-(?:black|(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)\b/g)) strays.push(`${file} ${cls}`);
    }
    expect(strays).toEqual([]);
  });
});

describe("design intelligence", () => {
  const base: DesignParams = { layout: "editorial", lead: "signal", canvas: "blush", headline: "Who decided that was our job.", emphasis: "our job", motifs: ["stripe", "heart", "flower"] as DesignParams["motifs"], headlineScale: 1, logoScale: 1, textDensity: 1 };
  it("interprets owner feedback into design changes", () => {
    const keys = extractSignals("Make the headline larger, logo more prominent and use more pink", ["visual"]).map((s) => s.key);
    expect(keys).toEqual(expect.arrayContaining(["headline_larger", "logo_larger", "more_pink"]));
    const p = applyVisualSignals(base, keys);
    expect(p.headlineScale).toBeGreaterThan(1);
    expect(p.logoScale).toBeGreaterThan(1);
    expect(p.lead).toBe("hot");
  });
  it("renders correct dimensions and never more than two motifs", () => {
    const svg = renderDesignSvg({ format: "story", params: base });
    expect(svg).toContain('viewBox="0 0 1080 1920"');
    const flowers = svg.split(`fill="${colours.sunshine}"/></g>`).length - 1; // flower centres
    expect(flowers).toBe(0); // third motif (flower) dropped
  });
  it("never sets the headline in a bright that is too faint for the canvas", () => {
    for (const canvas of ["white", ...lights.filter((l) => l !== "redMist")] as DesignParams["canvas"][])
      for (const lead of ["signal", "hot", "tangerine"] as const) {
        const svg = renderDesignSvg({ format: "ig_square", params: { ...base, canvas, lead, motifs: [] } });
        const fills = [...svg.matchAll(/<tspan[^>]* fill="(#[0-9A-F]{6})"/gi)].map((m) => m[1]);
        expect(fills.length).toBeGreaterThan(0);
        for (const f of fills) expect(contrastRatio(f, colours[canvas]), `${lead} on ${canvas}`).toBeGreaterThanOrEqual(3);
      }
  });
  it("keeps line breaks typed in the headline", () => {
    const svg = renderDesignSvg({ format: "ig_portrait", params: { ...base, layout: "poster", headline: "You did it.\nYou made it." } });
    expect(svg).toContain(">You did it.</tspan>");
    expect(svg).toContain(">You made it.</tspan>");
  });

  it("puts poster-layout headlines in white on the bright field", () => {
    const svg = renderDesignSvg({ format: "ig_square", params: { ...base, layout: "poster" } });
    expect(svg).toMatch(/font-size="\d+" fill="#FFFFFF"/);
  });
});
