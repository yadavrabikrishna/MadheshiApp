import { en } from '../../../i18n/resources/en';
import { np } from '../../../i18n/resources/np';
import {
  LOCAL_ANNOUNCEMENTS,
  localAnnouncementProvider,
  selectAnnouncements,
  type Announcement,
} from '..';

const make = (id: string, over: Partial<Announcement> = {}): Announcement => ({
  ...LOCAL_ANNOUNCEMENTS[0],
  id,
  ...over,
});

describe('local announcements', () => {
  it('contains the seven roadmap items in order, all planned', async () => {
    const all = selectAnnouncements(
      await localAnnouncementProvider.getAnnouncements(),
    );
    expect(all.map(a => a.title.en)).toEqual([
      'BS ↔ AD Date Converter',
      'Unit Converter',
      'Traditional Nepali Measurements',
      'EMI Calculator',
      'Loan Manager',
      'Share Manager',
      'Group Saving',
    ]);
    expect(all.map(a => a.category)).toEqual([
      'calculator',
      'calculator',
      'calculator',
      'calculator',
      'tool',
      'tool',
      'tool',
    ]);
    expect(all.every(a => a.status === 'planned' && a.active)).toBe(true);
    expect(new Set(all.map(a => a.id)).size).toBe(7);
  });

  it('has English and Nepali text for every item, from the translation files', () => {
    for (const item of LOCAL_ANNOUNCEMENTS) {
      expect(item.title.en.length).toBeGreaterThan(0);
      expect(item.description.np.length).toBeGreaterThan(0);
      expect(item.title.np).not.toBe(item.title.en);
    }
    expect(LOCAL_ANNOUNCEMENTS[4].title).toEqual({
      en: en['announcements.loanManager.title'],
      np: np['announcements.loanManager.title'],
    });
  });

  it('is text and icons only, with no target, link or image', () => {
    for (const item of LOCAL_ANNOUNCEMENTS) {
      expect(item.target).toBeUndefined();
      expect(Object.keys(item).sort()).toEqual(
        [
          'active',
          'category',
          'description',
          'icon',
          'id',
          'sortOrder',
          'status',
          'title',
        ].sort(),
      );
      expect(typeof item.icon).toBe('string');
    }
  });
});

describe('selectAnnouncements', () => {
  it('drops inactive items, sorts by sortOrder then id, and removes duplicate ids', () => {
    const result = selectAnnouncements([
      make('b', { sortOrder: 2 }),
      make('z', { sortOrder: 1 }),
      make('a', { sortOrder: 2 }),
      make('off', { sortOrder: 0, active: false }),
      make('a', { sortOrder: 9 }),
    ]);
    expect(result.map(a => a.id)).toEqual(['z', 'a', 'b']);
  });

  it('handles an empty list and does not change its input', () => {
    expect(selectAnnouncements([])).toEqual([]);
    const input = [make('b', { sortOrder: 2 }), make('a', { sortOrder: 1 })];
    selectAnnouncements(input);
    expect(input.map(a => a.id)).toEqual(['b', 'a']);
  });
});
