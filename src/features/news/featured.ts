import type { NewsPost } from './newsTypes';

/**
 * The post the Home screen features: the LATEST suitable post of the feed (the
 * feed is already newest first, so no extra ranking or hard-coded post). A post
 * is suitable when it has a usable ID and a title to show; a missing image or
 * category does not disqualify it (the card has fallbacks for both).
 */
export function selectFeaturedPost(
  posts: readonly NewsPost[],
): NewsPost | null {
  return (
    posts.find(
      post =>
        Number.isInteger(post.id) && post.id > 0 && post.title.trim() !== '',
    ) ?? null
  );
}
