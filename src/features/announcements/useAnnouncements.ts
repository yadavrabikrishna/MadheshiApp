import { useEffect, useState } from 'react';

import { localAnnouncementProvider } from './localAnnouncements';
import { selectAnnouncements } from './selectAnnouncements';
import type { Announcement, AnnouncementProvider } from './types';

/**
 * The announcements to show, from any provider. A provider that fails shows
 * nothing (the carousel simply does not appear); it never breaks Home. Nothing
 * is set after the component unmounts.
 */
export function useAnnouncements(
  provider: AnnouncementProvider = localAnnouncementProvider,
): Announcement[] {
  const [items, setItems] = useState<Announcement[]>([]);

  useEffect(() => {
    let cancelled = false;
    provider
      .getAnnouncements()
      .then(all => {
        if (!cancelled) {
          setItems(selectAnnouncements(all));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [provider]);

  return items;
}
