import type { ConsultantScope, InputOrigin } from "./types";

const memoryIds = new Map<ConsultantScope, string>();
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export function turnsStorageKey(scope: ConsultantScope) {
  // Preserve the existing prototype transcript in its original tab namespace.
  return scope === "experiment" ? "ncfg:consultant:turns:v1" : "ncfg:consultant:public:turns:v1";
}

function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // getRandomValues also works on a phone visiting a plain-HTTP local development host.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function getConversationId(scope: ConsultantScope) {
  const key = `ncfg:consultant:${scope}:conversation:v1`;
  const inMemory = memoryIds.get(scope);
  if (inMemory) return inMemory;
  let id = newId();
  try {
    const stored = sessionStorage.getItem(key);
    if (stored && uuid.test(stored)) id = stored;
    else sessionStorage.setItem(key, id);
  } catch {
    // Storage can be unavailable in a private or restricted browser.
  }
  memoryIds.set(scope, id);
  return id;
}

export function createConsultantTurn(scope: ConsultantScope, origin: InputOrigin) {
  return { conversationId: getConversationId(scope), turnId: newId(), ...origin };
}
