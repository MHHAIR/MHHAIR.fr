import { revalidateTag } from "next/cache";

/** One tag for everything a visitor reads without signing in: settings, theme, home page, catalogue, photos. */
export const CONTENT_TAG = "content";

/**
 * Payload hook: drops the cached public content as soon as the owner saves or deletes something,
 * so her change is on the site at the next page load.
 */
export function refreshContent() {
  try {
    revalidateTag(CONTENT_TAG);
  } catch {
    // Outside the site (seed and other scripts) there is no cache to drop.
  }
}
