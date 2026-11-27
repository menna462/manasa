// src/lib/device.ts
// Utility to generate a stable browser device fingerprint for code locking.
// The fingerprint is built from multiple browser/hardware properties that remain
// consistent across page refreshes but differ across different physical machines.
// It is NOT cryptographically secure but is sufficient to prevent casual code sharing.

/**
 * Generates a device fingerprint string based on stable browser/hardware traits.
 * Falls back to a stored UUID in localStorage when navigator data is unavailable (SSR).
 */
export function getDeviceFingerprint(): string {
  if (typeof window === "undefined") return "server-side";

  // Build a composite fingerprint from stable traits
  const traits: string[] = [
    navigator.userAgent || "",
    navigator.language || navigator.languages?.join(",") || "",
    String(screen.width || 0),
    String(screen.height || 0),
    String(screen.colorDepth || 0),
    Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    String(navigator.hardwareConcurrency || 0),
    String((navigator as any).deviceMemory || 0),
    navigator.platform || "",
  ];

  const raw = traits.join("|");

  // Simple 32-bit hash function (djb2 variant)
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) ^ raw.charCodeAt(i);
    hash = hash >>> 0; // Keep unsigned 32-bit
  }

  const fingerprint = `fp-${hash.toString(16).padStart(8, "0")}`;

  // Persist and reinforce with a localStorage UID to handle identical machines
  const LS_KEY = "ek_device_id";
  let storedId = localStorage.getItem(LS_KEY);
  if (!storedId) {
    // Generate a random suffix for first-time visits
    const rand = Math.random().toString(36).substring(2, 10);
    storedId = `${fingerprint}-${rand}`;
    localStorage.setItem(LS_KEY, storedId);
  }

  return storedId;
}

/**
 * Returns the device type (mobile / tablet / desktop) based on user agent + screen width.
 */
export function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  if (/Tablet|iPad|Touch/i.test(ua) || (screen.width <= 1024 && "ontouchstart" in window)) return "tablet";
  return "desktop";
}
