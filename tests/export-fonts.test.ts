import { describe, it, expect } from "vitest";
import { Resvg } from "@resvg/resvg-js";
import { rasterise } from "@/lib/design/png";

/** Dark pixels in a row of black text on white, read back from the exported PNG. */
async function ink(text: string, weight: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="60"><rect width="600" height="60" fill="#fff"/><text x="10" y="40" font-family="'Nunito Sans', sans-serif" font-weight="${weight}" font-size="30">${text}</text></svg>`;
  const png = await rasterise(svg, 600);
  const back = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="600" height="60"><image width="600" height="60" xlink:href="data:image/png;base64,${png.toString("base64")}"/></svg>`;
  const px = new Resvg(back).render().pixels;
  let dark = 0;
  let right = 0;
  for (let i = 0; i < px.length; i += 4)
    if (px[i] < 128) {
      dark++;
      right = Math.max(right, (i / 4) % 600);
    }
  return { dark, right };
}

describe("exported image fonts", () => {
  it("draws labels bolder than body text", async () => {
    const [regular, bold] = [await ink("WOMEN AT WORK", 400), await ink("WOMEN AT WORK", 800)];
    expect(regular.dark).toBeGreaterThan(0);
    expect(bold.dark).toBeGreaterThan(regular.dark * 1.4);
  });
  it("keeps the brand font when a line contains ✦", async () => {
    const [plain, starred] = [await ink("Illicit, illicit", 400), await ink("Illicit, illicit ✦", 400)];
    // The words keep their width, so the line only grows by a space and the ✦.
    expect(starred.right - plain.right).toBeGreaterThan(10);
    expect(starred.right - plain.right).toBeLessThan(50);
  });
});
