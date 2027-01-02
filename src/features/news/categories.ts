import type { NewsCategory, NewsPost } from './newsTypes';
import { htmlToText } from './wordpress';

/** A category needs MORE than this many posts to be offered. */
export const NEWS_CATEGORY_MIN_COUNT = 10;

const isWholeNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** One WordPress (or stored) category; null when any required field is unusable. */
export function mapWordPressCategory(raw: unknown): NewsCategory | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const { id, name, slug, parent, count } = raw as Record<string, unknown>;
  if (
    !isWholeNumber(id) ||
    id === 0 ||
    typeof name !== 'string' ||
    !name ||
    typeof slug !== 'string' ||
    !isWholeNumber(parent) ||
    !isWholeNumber(count)
  ) {
    return null;
  }
  return { id, name: htmlToText(name), slug, parent, count };
}

/** Top-level categories with more than `NEWS_CATEGORY_MIN_COUNT` posts. */
export const isEligibleCategory = (category: NewsCategory) =>
  category.parent === 0 && category.count > NEWS_CATEGORY_MIN_COUNT;

/**
 * The stand-in for WordPress search while offline: posts in the category whose
 * title or excerpt contains every search word. Posts cached without category
 * IDs are matched by the category's exact name.
 */
export function filterCachedPosts(
  posts: NewsPost[],
  search: string,
  category: NewsCategory | null,
): NewsPost[] {
  const fold = (text: string) => text.normalize('NFC').toLowerCase();
  const words = fold(search).split(/\s+/).filter(Boolean);
  return posts.filter(post => {
    if (
      category &&
      !(post.categoryIds.length
        ? post.categoryIds.includes(category.id)
        : post.categories.includes(category.name))
    ) {
      return false;
    }
    const text = fold(`${post.title} ${post.excerpt}`);
    return words.every(word => text.includes(word));
  });
}
