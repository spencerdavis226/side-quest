/**
 * Shared headless Playwright Chromium + Sharp art synthesis runner.
 * Used by M1–M4 pipelines (`scripts/art-synth/`) for WebGL2 + Canvas2D
 * multi-layer painterly rendering and WebP export within <= 500 KiB.
 */
import { chromium, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { dirname } from "node:path";

export const MAX_IMAGE_BYTES = 500 * 1024;

export interface SynthContext {
  page: Page;
}

export async function withSynthBrowser<T>(
  fn: (ctx: SynthContext) => Promise<T>,
): Promise<T> {
  const browser: Browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader"],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 1280 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    // Guard against tsx/esbuild keepNames injecting `__name(...)` into page.evaluate closures
    await page.addInitScript("globalThis.__name = (fn) => fn;");
    await page.setContent("<!doctype html><html><body></body></html>");
    await page.evaluate("globalThis.__name = (fn) => fn;");
    return await fn({ page });
  } finally {
    await browser.close();
  }
}

export async function savePngBase64AsWebp(
  base64Png: string,
  width: number,
  height: number,
  outPath: string,
  quality = 80,
): Promise<number> {
  const pngBuf = Buffer.from(
    base64Png.replace(/^data:image\/png;base64,/, ""),
    "base64",
  );
  return saveBufferAsWebp(pngBuf, width, height, outPath, quality);
}

export async function saveBufferAsWebp(
  inputBuf: Buffer,
  width: number,
  height: number,
  outPath: string,
  quality = 80,
): Promise<number> {
  await mkdir(dirname(outPath), { recursive: true });
  await sharp(inputBuf)
    .resize(width, height, { fit: "fill" })
    .webp({ quality, effort: 6 })
    .toFile(outPath);
  const bytes = (await stat(outPath)).size;
  if (bytes > MAX_IMAGE_BYTES) {
    throw Error(`${outPath} exceeds 500 KiB (${bytes} bytes)`);
  }
  console.log(`${outPath}: ${width}x${height} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}
