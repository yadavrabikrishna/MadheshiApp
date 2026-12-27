import { en } from '../../i18n/resources/en';
import { np } from '../../i18n/resources/np';
import type { TranslationKey } from '../../i18n/resources/en';
import type {
  Announcement,
  AnnouncementCategory,
  AnnouncementProvider,
} from './types';

const text = (key: TranslationKey) => ({ en: en[key], np: np[key] });

const item = (
  id: string,
  category: AnnouncementCategory,
  icon: Announcement['icon'],
  sortOrder: number,
  titleKey: TranslationKey,
  descriptionKey: TranslationKey,
): Announcement => ({
  id,
  category,
  title: text(titleKey),
  description: text(descriptionKey),
  icon,
  status: 'planned',
  sortOrder,
  active: true,
});

/**
 * The roadmap announced in this release, bundled with the app so it works
 * offline. The words live in the app's translation files like every other
 * string; this list only maps them into the normalized model.
 */
export const LOCAL_ANNOUNCEMENTS: readonly Announcement[] = [
  item(
    'bs-ad-converter',
    'calculator',
    'swap-horizontal-outline',
    10,
    'announcements.bsAdConverter.title',
    'announcements.bsAdConverter.description',
  ),
  item(
    'unit-converter',
    'calculator',
    'scale-outline',
    20,
    'announcements.unitConverter.title',
    'announcements.unitConverter.description',
  ),
  item(
    'traditional-measurements',
    'calculator',
    'resize-outline',
    30,
    'announcements.traditionalMeasurements.title',
    'announcements.traditionalMeasurements.description',
  ),
  item(
    'emi-calculator',
    'calculator',
    'calculator-outline',
    40,
    'announcements.emi.title',
    'announcements.emi.description',
  ),
  item(
    'loan-manager',
    'tool',
    'wallet-outline',
    50,
    'announcements.loanManager.title',
    'announcements.loanManager.description',
  ),
  item(
    'share-manager',
    'tool',
    'trending-up-outline',
    60,
    'announcements.shareManager.title',
    'announcements.shareManager.description',
  ),
  item(
    'group-saving',
    'tool',
    'people-outline',
    70,
    'announcements.groupSaving.title',
    'announcements.groupSaving.description',
  ),
];

/** The provider for this release: bundled data, no network. */
export const localAnnouncementProvider: AnnouncementProvider = {
  getAnnouncements: () => Promise.resolve([...LOCAL_ANNOUNCEMENTS]),
};
