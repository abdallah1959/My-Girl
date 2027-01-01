export interface NormalizedInvite {
  email: string;
  displayName: string;
}

function isValidEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function normalizeInvitePayload(payload: unknown): NormalizedInvite | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const email = typeof record.email === "string"
    ? record.email.trim().toLowerCase()
    : "";

  if (!isValidEmail(email)) {
    return null;
  }

  const providedName = typeof record.display_name === "string"
    ? record.display_name.trim()
    : "";
  const displayName = (providedName || email.split("@")[0]).slice(0, 80);

  return { email, displayName };
}

export function secureEquals(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);

  if (a.length !== b.length) {
    return false;
  }

  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a[i] ^ b[i];
  }

  return difference === 0;
}

export function extractBearerToken(authorization: string | null): string | null {
  if (!authorization) {
    return null;
  }

  const match = authorization.match(/^Bearer\\s+(\\S+)$/i);
  return match?.[1] ?? null;
}
