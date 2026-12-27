import type { IconName } from '../../components';
import type { Language } from '../../types/preferences';

/** The text of an announcement in every app language. */
export type LocalizedText = Record<Language, string>;

export type AnnouncementCategory = 'calculator' | 'tool';

/**
 * `planned`: on the roadmap, no date yet. `upcoming`: being built. Neither is
 * available in the app, so neither is ever tappable.
 */
export type AnnouncementStatus = 'planned' | 'upcoming';

/**
 * Where an announcement could lead once its feature exists. Part of the model
 * so a future provider can supply it; the carousel does not act on it yet,
 * because everything announced so far is unavailable.
 */
export type AnnouncementTarget =
  | { kind: 'route'; name: string }
  | { kind: 'url'; url: string };

/**
 * The one announcement shape the carousel understands, whatever the source
 * (bundled data now; a Firebase or WordPress REST provider later maps its
 * response into this).
 */
export interface Announcement {
  /** Stable across releases and sources: used as the React key. */
  id: string;
  category: AnnouncementCategory;
  title: LocalizedText;
  description: LocalizedText;
  /** An Ionicons name: announcements are text and icons only, never images. */
  icon: IconName;
  status: AnnouncementStatus;
  /** Ascending; ties are broken by `id`. */
  sortOrder: number;
  /** Inactive announcements are never shown. */
  active: boolean;
  target?: AnnouncementTarget;
}

/** A source of announcements. Fetching lives here, never in the UI. */
export interface AnnouncementProvider {
  getAnnouncements(): Promise<Announcement[]>;
}
