/**
 * Website URLs that may be articles: `https://madheshi.com/<slug>/`. Pages and
 * categories have the same shape, so a match is only a candidate until
 * WordPress says what it is. Keep this in step with AndroidManifest.xml.
 */
const SITE_HOST = 'madheshi.com';
const SINGLE_SEGMENT = /^\/([^/.]+)\/?$/;

/**
 * Website paths known not to be articles. They go to the browser without a
 * request, even offline. `website/assetlinks.json` excludes the same list on
 * Android 15+ (a test keeps them equal). Missing entries are still classified
 * by WordPress, so this list is only a shortcut.
 */
export const NON_ARTICLE_SLUGS: readonly string[] = [
  'about',
  'contact',
  'privacy-policy',
  'editorial-policy',
  'terms-and-conditions',
  'disclaimer',
  'copyright',
  'agriculture',
  'crime-and-law',
  'education',
  'enconomy-and-business',
  'entertainment',
  'environment',
  'health',
  'international',
  'lifestyle',
  'national',
  'nepal',
  'religion-and-culture',
  'rojgar',
  'science',
  'society',
  'sports',
  'technology',
  'wp-admin',
];

/** Whether this is an https address on the website, whatever its path. */
export function isSiteUrl(url: unknown): url is string {
  return (
    typeof url === 'string' &&
    /^https:\/\/madheshi\.com(?=[/?#]|$)/i.test(url.trim())
  );
}

/**
 * Returns the decoded slug of a single-segment website URL, or null. Parsed by
 * pattern so it does not depend on the runtime's URL implementation.
 */
export function parseArticleUrl(url: unknown): string | null {
  if (typeof url !== 'string') {
    return null;
  }
  const parts = /^https:\/\/([^/?#]+)([^?#]*)/i.exec(url.trim());
  // A port or `user@` stays part of the authority, so it fails this comparison.
  if (!parts || parts[1].toLowerCase() !== SITE_HOST) {
    return null;
  }
  const path = SINGLE_SEGMENT.exec(parts[2]);
  if (!path) {
    return null;
  }
  try {
    const slug = decodeURIComponent(path[1]);
    return /[\s./\\?#]/.test(slug) ? null : slug;
  } catch {
    return null;
  }
}

/**
 * Whether a URL could be an article: a single-segment website URL that is not a
 * known page or category. Only WordPress can say whether it really is one.
 */
export function isArticleCandidate(url: unknown): boolean {
  const slug = parseArticleUrl(url);
  return slug !== null && !NON_ARTICLE_SLUGS.includes(slug.toLowerCase());
}

/** Whether a WordPress slug (often percent-encoded) is the slug from a URL. */
export function isSameSlug(candidate: unknown, slug: string): boolean {
  if (typeof candidate !== 'string') {
    return false;
  }
  try {
    return decodeURIComponent(candidate).toLowerCase() === slug.toLowerCase();
  } catch {
    return false;
  }
}
