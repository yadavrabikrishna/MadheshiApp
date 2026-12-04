import type { NewsPost } from './newsTypes';

/** Only the parts of the WordPress REST post this app reads. */
interface WordPressMedia {
  source_url?: unknown;
  media_details?: { sizes?: Record<string, { source_url?: unknown }> };
}

interface WordPressPost {
  id?: unknown;
  date?: unknown;
  link?: unknown;
  title?: { rendered?: unknown };
  excerpt?: { rendered?: unknown };
  _embedded?: {
    'wp:featuredmedia'?: WordPressMedia[];
    'wp:term'?: { taxonomy?: unknown; name?: unknown }[][];
  };
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  copy: '©',
};

/** Decodes `&amp;`, `&#8211;`, `&#x2019;` and the common named entities; unknown ones stay as they are. */
export function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi,
    (match, entity: string) => {
      if (entity[0] === '#') {
        const code =
          entity[1] === 'x' || entity[1] === 'X'
            ? parseInt(entity.slice(2), 16)
            : parseInt(entity.slice(1), 10);
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    },
  );
}

/**
 * WordPress sends `title.rendered` / `excerpt.rendered` as HTML (`<p>…</p>`,
 * `&#8211;`, `&hellip;`). Strip the tags and decode the entities so the card
 * shows the text. The wording is untouched.
 */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/p>\s*<p[^>]*>/gi, ' ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

export function httpUrl(value: unknown): string | null {
  return typeof value === 'string' && /^https?:\/\//i.test(value)
    ? value
    : null;
}

/**
 * Category names from `_embedded['wp:term']` (the `category` taxonomy only; tags
 * are ignored), as published. Shared by the feed and the article mapping.
 */
export function categoryNames(
  terms: { taxonomy?: unknown; name?: unknown }[][] | undefined,
): string[] {
  return (Array.isArray(terms) ? terms : [])
    .flat()
    .filter(term => term?.taxonomy === 'category')
    .flatMap(term =>
      typeof term.name === 'string' && term.name ? [htmlToText(term.name)] : [],
    );
}

/** The featured image: a card-sized rendition when WordPress made one, else the original. */
function featuredImageUrl(post: WordPressPost): string | null {
  const media = post._embedded?.['wp:featuredmedia']?.[0];
  if (!media || typeof media !== 'object') {
    return null;
  }
  const sizes = media.media_details?.sizes;
  return (
    httpUrl(sizes?.medium_large?.source_url) ??
    httpUrl(sizes?.large?.source_url) ??
    httpUrl(sizes?.medium?.source_url) ??
    httpUrl(media.source_url)
  );
}

/** Maps one WordPress post; returns null for an entry without a usable numeric ID. */
export function mapWordPressPost(raw: unknown): NewsPost | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const post = raw as WordPressPost;
  if (
    typeof post.id !== 'number' ||
    !Number.isInteger(post.id) ||
    post.id <= 0
  ) {
    return null;
  }
  return {
    id: post.id,
    title:
      typeof post.title?.rendered === 'string'
        ? htmlToText(post.title.rendered)
        : '',
    excerpt:
      typeof post.excerpt?.rendered === 'string'
        ? htmlToText(post.excerpt.rendered)
        : '',
    date: typeof post.date === 'string' ? post.date : '',
    link: typeof post.link === 'string' ? post.link : '',
    imageUrl: featuredImageUrl(post),
    categories: categoryNames(post._embedded?.['wp:term']),
  };
}
