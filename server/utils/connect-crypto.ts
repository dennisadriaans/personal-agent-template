// AES-256-GCM encryption for stored OAuth secrets, using Web Crypto so it runs
// identically on Cloudflare Workers and Node. Key comes from CONNECTION_ENC_KEY
// (base64-encoded 32 bytes — generate with `openssl rand -base64 32`).

let keyPromise: Promise<CryptoKey> | undefined;

function importKey(): Promise<CryptoKey> {
  const raw = process.env.CONNECTION_ENC_KEY?.trim();
  if (!raw) {
    throw new Error("CONNECTION_ENC_KEY is not configured");
  }
  const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  if (bytes.byteLength !== 32) {
    throw new Error("CONNECTION_ENC_KEY must decode to 32 bytes (base64 of `openssl rand -base64 32`)");
  }
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

function getKey(): Promise<CryptoKey> {
  keyPromise ??= importKey();
  return keyPromise;
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

/** Encrypt a string → `base64(iv).base64(ciphertext)`. */
export async function encryptSecret(plaintext: string): Promise<string> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(plaintext);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    data as BufferSource,
  );
  return `${toBase64(iv)}.${toBase64(new Uint8Array(cipher))}`;
}

/** Decrypt a value produced by {@link encryptSecret}. */
export async function decryptSecret(value: string): Promise<string> {
  const [ivPart, dataPart] = value.split(".");
  if (!ivPart || !dataPart) {
    throw new Error("Malformed encrypted value");
  }
  const key = await getKey();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(ivPart) as BufferSource },
    key,
    fromBase64(dataPart) as BufferSource,
  );
  return new TextDecoder().decode(plain);
}
