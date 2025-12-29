import {
  scryptSync,
  randomBytes,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hashedPassword = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hashedPassword}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;

  const keyBuffer = Buffer.from(key, "hex");
  const derivedKey = scryptSync(password, salt, 64);

  return timingSafeEqual(keyBuffer, derivedKey);
}

export function generateSessionId(): string {
  return randomUUID();
}

export function generateUserId(): string {
  return randomUUID();
}
