import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { assets, designs } from "@/db/schema";
import { readStored } from "../files";

/**
 * Font files used when rasterising designs. ./fonts holds the open-licence Google Fonts
 * (Anton, Cormorant Garamond, Nunito Sans, Mrs Saint Delafield; OFL) plus Brolia. Add the
 * licensed Silk Serif ExtraLight file here to replace the Cormorant fallback. The renderer can't read
 * weights out of a variable font, so Nunito Sans also has fixed Regular and ExtraBold files.
 */
function fontFiles(): string[] {
  const dirs = [path.join(process.cwd(), "fonts"), path.join(process.cwd(), "src", "app")];
  return dirs.flatMap((d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.(ttf|otf)$/i.test(f)).map((f) => path.join(d, f)) : []));
}

/** The renderer can't fetch studio addresses, so put library images (the logo) straight into the artwork. */
async function inlineLibraryImages(db: Db, svg: string): Promise<string> {
  let out = svg;
  for (const [href, id] of svg.matchAll(/href="\/api\/files\/([0-9a-f-]{36})"/g)) {
    const a = await db.query.assets.findFirst({ where: eq(assets.id, id) });
    if (!a?.path) continue;
    try {
      out = out.replaceAll(href, `href="data:${a.mime ?? "image/png"};base64,${readStored(a.path).toString("base64")}"`);
    } catch (e) {
      console.error(`[sbf] could not add "${a.name}" to a design:`, e);
    }
  }
  return out;
}

const STAR = "\u{F0726}";

/** SVG artwork to PNG, using the bundled fonts. */
export async function rasterise(svg: string, width: number): Promise<Buffer> {
  const { Resvg } = await import("@resvg/resvg-js");
  const clean = svg
    // Remote @import fonts can't load server-side; strip and rely on local font files.
    .replace(/<style>@import[^<]*<\/style>/, "")
    // The brand fonts have no ✦, and the renderer moves a whole line to any font that covers every character.
    // STAR is a private character found only in fonts/SBFStar-Regular.ttf, so just the ✦ changes font.
    .replace(/>([^<]*✦[^<]*)</g, (m) => m.replaceAll("✦", STAR));
  const r = new Resvg(clean, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles: fontFiles(), loadSystemFonts: true, defaultFontFamily: "Nunito Sans" },
  });
  return Buffer.from(r.render().asPng());
}

/** Instagram takes JPEG only (Meta's content publishing guide), so networks collect this one. */
export async function designJpeg(db: Db, designId: string): Promise<Buffer> {
  const { default: sharp } = await import("sharp");
  const { bytes } = await designPng(db, designId);
  return sharp(bytes).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer();
}

/** Rasterise a design to PNG (uploaded PNG/JPEG designs are returned as-is). */
export async function designPng(db: Db, designId: string): Promise<{ bytes: Buffer; mime: string }> {
  const d = await db.query.designs.findFirst({ where: eq(designs.id, designId) });
  if (!d) throw new Error("Design not found");
  if (d.uploadPath && d.uploadMime && d.uploadMime !== "image/svg+xml") return { bytes: readStored(d.uploadPath), mime: d.uploadMime };
  const svg = d.uploadPath ? readStored(d.uploadPath).toString("utf8") : d.svg;
  if (!svg) throw new Error("Design has no artwork");
  return { bytes: await rasterise(await inlineLibraryImages(db, svg), d.width), mime: "image/png" };
}
