import type { NewsPost } from './newsTypes';

/**
 * The post the Home screen features: the LATEST suitable post of the feed (the
 * feed is already newest first, so no extra ranking or hard-coded post). A post
 * is suitable when it has a usable ID and a title to show; a missing image or
 * category does not disqualify it (the card has fallbacks for both).
 */
function isSuitable(post: NewsPost): boolean {
  return Number.isInteger(post.id) && post.id > 0 && post.title.trim() !== '';
}

export function selectFeaturedPost(
  posts: readonly NewsPost[],
): NewsPost | null {
  return posts.find(isSuitable) ?? null;
}

/** How many articles Home's Featured News carousel shows at most. */
export const HOME_FEATURED_NEWS_LIMIT = 4;

/**
 * The posts of Home's Featured News carousel: the newest suitable posts of the
 * feed (already newest first), at most `limit`, each ID once.
 */
export function selectFeaturedPosts(
  posts: readonly NewsPost[],
  limit: number = HOME_FEATURED_NEWS_LIMIT,
): NewsPost[] {
  const seen = new Set<number>();
  const featured: NewsPost[] = [];
  for (const post of posts) {
    if (featured.length >= limit) {
      break;
    }
    if (isSuitable(post) && !seen.has(post.id)) {
      seen.add(post.id);
      featured.push(post);
    }
  }
  return featured;
}

/** How many previews Home's Latest News shows at most. */
export const HOME_LATEST_NEWS_LIMIT = 5;

/**
 * The posts of Home's Latest News preview: the next suitable posts of the same
 * feed (newest first), never the featured one, at most `limit`. Duplicate IDs are
 * skipped, so no article appears twice on Home.
 */
export function selectLatestPosts(
  posts: readonly NewsPost[],
  featured: NewsPost | readonly NewsPost[] | null,
  limit: number = HOME_LATEST_NEWS_LIMIT,
): NewsPost[] {
  const excluded: readonly NewsPost[] = featured
    ? 'id' in featured
      ? [featured]
      : featured
    : [];
  const seen = new Set<number>(excluded.map(post => post.id));
  const latest: NewsPost[] = [];
  for (const post of posts) {
    if (latest.length >= limit) {
      break;
    }
    if (isSuitable(post) && !seen.has(post.id)) {
      seen.add(post.id);
      latest.push(post);
    }
  }
  return latest;
}
