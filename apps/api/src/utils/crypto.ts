import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const KEY_SIZE = 32;
const IV_SIZE = 12;

function getKey(secret: string) {
  return createHash("sha256").update(secret).digest().subarray(0, KEY_SIZE);
}

export function encryptSecret(secret: string, keySeed: string) {
  const iv = randomBytes(IV_SIZE);
  const cipher = createCipheriv("aes-256-gcm", getKey(keySeed), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(value: string, keySeed: string) {
  if (!value.startsWith("enc:v1:")) {
    return value;
  }

  const [, , ivText, tagText, payloadText] = value.split(":");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getKey(keySeed),
    Buffer.from(ivText, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagText, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payloadText, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

