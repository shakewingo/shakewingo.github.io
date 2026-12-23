// The Night Side: private writing that ships with the public site as ciphertext.
// `scripts/night-side.mjs` seals it on the owner's machine; the browser opens it.
// Both run this file (Node with type stripping), so it only uses Web Crypto.
import type { Lang } from "./post-format.ts";

export type NightSideVersion = {
  title: string;
  date: string;
  summary?: string;
  readingMinutes: number;
  markdown: string;
};

export type NightSideEntry = {
  slug: string;
  versions: Partial<Record<Lang, NightSideVersion>>;
};

/** What the public can see: no titles, dates, or number of entries. */
export type SealedNightSide = {
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
};

const ITERATIONS = 600_000;
// Entries are padded to a multiple of this, so size says little about content.
const BLOCK = 32 * 1024;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase.trim().normalize("NFC")),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function seal(
  passphrase: string,
  entries: NightSideEntry[],
): Promise<SealedNightSide> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const json = new TextEncoder().encode(JSON.stringify(entries));
  // Trailing spaces are valid JSON whitespace, so opening needs no unpadding.
  const padded = new Uint8Array(Math.ceil(json.length / BLOCK) * BLOCK).fill(32);
  padded.set(json);
  const key = await deriveKey(passphrase, salt, ITERATIONS);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, padded);
  return {
    version: 1,
    iterations: ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data)),
  };
}

/** Resolves to the entries, or to null when the passphrase is wrong. */
export async function unseal(
  passphrase: string,
  sealed: SealedNightSide,
): Promise<NightSideEntry[] | null> {
  const key = await deriveKey(
    passphrase,
    fromBase64(sealed.salt),
    sealed.iterations,
  );
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(sealed.iv) },
      key,
      fromBase64(sealed.data),
    );
  } catch {
    return null;
  }
  return JSON.parse(new TextDecoder().decode(plain)) as NightSideEntry[];
}
