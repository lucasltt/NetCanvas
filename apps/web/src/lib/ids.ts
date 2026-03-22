function buildUuidFromRandomValues(randomValues: Uint8Array) {
  randomValues[6] = (randomValues[6] & 0x0f) | 0x40;
  randomValues[8] = (randomValues[8] & 0x3f) | 0x80;

  const segments = [
    Array.from(randomValues.slice(0, 4)),
    Array.from(randomValues.slice(4, 6)),
    Array.from(randomValues.slice(6, 8)),
    Array.from(randomValues.slice(8, 10)),
    Array.from(randomValues.slice(10, 16)),
  ];

  return segments
    .map((segment) => segment.map((value) => value.toString(16).padStart(2, "0")).join(""))
    .join("-");
}

export function createId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const values = new Uint8Array(16);
    globalThis.crypto.getRandomValues(values);
    return buildUuidFromRandomValues(values);
  }

  return `fallback-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}
