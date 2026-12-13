import {
  normalizeCustomPack,
  type CustomCardInput,
  type CustomCardKind,
  type CustomPack,
} from "./custom-packs";

// Zero-backend pack sharing via compressed URL hash (`#import=<payload>`).
// Uses native `CompressionStream("deflate-raw")` (Safari 26+, modern Chromium,
// Node 22+) + compact wire encoding so a 20-card House Rules deck fits inside
// a crisp, fast-scanning QR code.

export const IMPORT_HASH_PREFIX = "#import=";
/** Reject absurdly large import hashes before decompressing. */
const MAX_PAYLOAD_CHARS = 12_000;
const MAX_DECOMPRESSED_BYTES = 48_000;

interface WirePack {
  v: 1;
  t: string;
  // [title, rules, kind?, highOrSecret?, low?]
  c: (string | undefined)[][];
}

const KIND_CODES: Record<CustomCardKind, string> = {
  plain: "p",
  coin: "c",
  d6: "6",
  d20: "2",
  secret: "s",
};

const CODE_TO_KIND: Record<string, CustomCardKind> = {
  p: "plain",
  c: "coin",
  "6": "d6",
  "2": "d20",
  s: "secret",
};

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function deflateRaw(input: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([new Uint8Array(input)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function inflateRaw(input: Uint8Array): Promise<Uint8Array | null> {
  try {
    const stream = new Blob([new Uint8Array(input)])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const ch of chunks) {
      out.set(ch, offset);
      offset += ch.byteLength;
    }
    return out;
  } catch {
    return null;
  }
}

function toWire(pack: CustomPack): WirePack {
  return {
    v: 1,
    t: pack.title,
    c: pack.cards.map((card) => {
      const row: (string | undefined)[] = [card.title, card.rules];
      if (card.kind !== "plain") {
        row.push(KIND_CODES[card.kind]);
        if (card.kind === "secret") {
          if (card.secret) row.push(card.secret);
        } else {
          if (card.highText || card.lowText) row.push(card.highText ?? "");
          if (card.lowText) row.push(card.lowText);
        }
      }
      return row;
    }),
  };
}

function fromWire(wire: unknown): CustomPack | null {
  if (!wire || typeof wire !== "object") return null;
  const obj = wire as Partial<WirePack>;
  if (obj.v !== 1 || typeof obj.t !== "string" || !Array.isArray(obj.c))
    return null;
  const cards: Partial<CustomCardInput>[] = [];
  for (const row of obj.c) {
    if (!Array.isArray(row) || typeof row[0] !== "string" || typeof row[1] !== "string")
      continue;
    const kind = CODE_TO_KIND[String(row[2] ?? "p")] ?? "plain";
    const card: Partial<CustomCardInput> = {
      title: row[0],
      rules: row[1],
      kind,
    };
    if (kind === "secret" && typeof row[3] === "string") {
      card.secret = row[3];
    } else if (kind !== "plain") {
      if (typeof row[3] === "string" && row[3]) card.highText = row[3];
      if (typeof row[4] === "string" && row[4]) card.lowText = row[4];
    }
    cards.push(card);
  }
  return normalizeCustomPack({ version: 1, title: obj.t, cards });
}

/** Compress a custom pack into a URL-safe payload string (`deflate-raw` +
 * base64url). */
export async function encodeSharedPack(pack: CustomPack): Promise<string> {
  const json = JSON.stringify(toWire(pack));
  const raw = new TextEncoder().encode(json);
  const zipped = await deflateRaw(raw);
  return toBase64Url(zipped);
}

/** Decode and strictly validate a compressed shared pack payload. Returns null
 * on any malformed, tampered, or oversized input. */
export async function decodeSharedPack(
  payload: string,
): Promise<CustomPack | null> {
  if (!payload || payload.length > MAX_PAYLOAD_CHARS) return null;
  const bytes = fromBase64Url(payload.trim());
  if (!bytes) return null;
  const inflated = await inflateRaw(bytes);
  if (!inflated) return null;
  try {
    const text = new TextDecoder().decode(inflated);
    return fromWire(JSON.parse(text));
  } catch {
    return null;
  }
}

export function extractImportPayload(hash: string): string | null {
  if (!hash.startsWith(IMPORT_HASH_PREFIX)) return null;
  const payload = hash.slice(IMPORT_HASH_PREFIX.length).trim();
  return payload || null;
}

export async function buildShareUrl(
  pack: CustomPack,
  baseUrl = `${window.location.origin}${window.location.pathname}`,
): Promise<string> {
  const payload = await encodeSharedPack(pack);
  return `${baseUrl}${IMPORT_HASH_PREFIX}${payload}`;
}
