import type { Announcement } from './types';

/** What the carousel shows: only active items, in `sortOrder` then `id` order, without duplicate IDs. */
export function selectAnnouncements(
  announcements: readonly Announcement[],
): Announcement[] {
  const seen = new Set<string>();
  return announcements
    .filter(item => {
      if (!item.active || seen.has(item.id)) {
        return false;
      }
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}
