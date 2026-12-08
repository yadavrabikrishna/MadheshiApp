import { parseArticleHtml } from './articleHtml';
import type { NewsArticle } from './articleTypes';
import { categoryNames, htmlToText, httpUrl } from './wordpress';

interface WordPressMedia {
  source_url?: unknown;
  alt_text?: unknown;
  media_details?: { sizes?: Record<string, { source_url?: unknown }> };
}

interface WordPressArticle {
  id?: unknown;
  date?: unknown;
  link?: unknown;
  title?: { rendered?: unknown };
  content?: { rendered?: unknown; protected?: unknown };
  /** Advanced Custom Fields; WordPress sends `false` or `[]` when there are none. */
  acf?: unknown;
  _embedded?: {
    author?: { name?: unknown }[];
    'wp:featuredmedia'?: WordPressMedia[];
    'wp:term'?: { taxonomy?: unknown; name?: unknown }[][];
  };
}

/**
 * The original source from the post's own `acf.source_name` / `acf.source_url`.
 * Nothing else is ever used. A blank name gives no source at all; a missing or
 * non-http(s) address leaves the name without a link.
 */
function articleSource(acf: unknown): {
  sourceName: string | null;
  sourceUrl: string | null;
} {
  if (typeof acf !== 'object' || acf === null || Array.isArray(acf)) {
    return { sourceName: null, sourceUrl: null };
  }
  const fields = acf as { source_name?: unknown; source_url?: unknown };
  const name =
    typeof fields.source_name === 'string'
      ? htmlToText(fields.source_name).trim()
      : '';
  const url =
    typeof fields.source_url === 'string' ? fields.source_url.trim() : '';
  return {
    sourceName: name || null,
    sourceUrl: name ? validSourceUrl(url) : null,
  };
}

/** An http(s) address without spaces; anything else is not a usable link. */
function validSourceUrl(value: unknown): string | null {
  return typeof value === 'string' && /^https?:\/\/[^\s/?#]\S*$/i.test(value)
    ? value
    : null;
}

/** The featured image for the article header: the largest sensible rendition. */
function articleImage(media: WordPressMedia | undefined) {
  if (!media || typeof media !== 'object') {
    return { url: null, alt: '' };
  }
  const sizes = media.media_details?.sizes;
  return {
    url:
      httpUrl(sizes?.large?.source_url) ??
      httpUrl(media.source_url) ??
      httpUrl(sizes?.medium_large?.source_url) ??
      httpUrl(sizes?.medium?.source_url),
    alt: typeof media.alt_text === 'string' ? htmlToText(media.alt_text) : '',
  };
}

/**
 * Maps a WordPress post (`posts/{id}?_embed=author,wp:featuredmedia,wp:term`)
 * to the article the detail screen shows. Returns null when it is not a post
 * with a usable numeric ID. Missing optional data (author, image, categories,
 * date) simply comes out empty.
 */
export function mapWordPressArticle(raw: unknown): NewsArticle | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const post = raw as WordPressArticle;
  if (
    typeof post.id !== 'number' ||
    !Number.isInteger(post.id) ||
    post.id <= 0
  ) {
    return null;
  }
  const embedded = post._embedded;
  const authorName = embedded?.author?.[0]?.name;
  const image = articleImage(embedded?.['wp:featuredmedia']?.[0]);
  const categories = categoryNames(embedded?.['wp:term']);
  const source = articleSource(post.acf);
  const isProtected = post.content?.protected === true;
  const html =
    !isProtected && typeof post.content?.rendered === 'string'
      ? post.content.rendered
      : '';

  return {
    id: post.id,
    title:
      typeof post.title?.rendered === 'string'
        ? htmlToText(post.title.rendered)
        : '',
    date: typeof post.date === 'string' ? post.date : '',
    link: typeof post.link === 'string' ? post.link : '',
    author:
      typeof authorName === 'string' && authorName.trim()
        ? htmlToText(authorName)
        : null,
    sourceName: source.sourceName,
    sourceUrl: source.sourceUrl,
    categories: [...new Set(categories)],
    imageUrl: image.url,
    imageAlt: image.alt,
    blocks: parseArticleHtml(html),
    isProtected,
  };
}

const BLOCK_TYPES = new Set([
  'paragraph',
  'heading',
  'list',
  'quote',
  'image',
  'code',
  'rule',
  'embed',
]);

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/**
 * Rebuilds an article from a saved snapshot (parsed JSON of unknown shape).
 * Returns null when it is not a usable article, so a damaged saved record is
 * ignored instead of crashing the screen. Optional fields that are missing or
 * of the wrong type come out empty.
 */
export function restoreSavedArticle(raw: unknown): NewsArticle | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const saved = raw as Record<string, unknown>;
  if (
    typeof saved.id !== 'number' ||
    !Number.isInteger(saved.id) ||
    saved.id <= 0 ||
    !Array.isArray(saved.blocks) ||
    !saved.blocks.every(
      block =>
        typeof block === 'object' &&
        block !== null &&
        BLOCK_TYPES.has((block as { type?: unknown }).type as string),
    )
  ) {
    return null;
  }
  return {
    id: saved.id,
    title: text(saved.title),
    date: text(saved.date),
    link: text(saved.link),
    author:
      typeof saved.author === 'string' && saved.author ? saved.author : null,
    // Saved before the source existed (or damaged): no source, never a guess.
    sourceName:
      typeof saved.sourceName === 'string' && saved.sourceName.trim()
        ? saved.sourceName
        : null,
    sourceUrl:
      typeof saved.sourceName === 'string' &&
      saved.sourceName.trim() &&
      validSourceUrl(saved.sourceUrl)
        ? (saved.sourceUrl as string)
        : null,
    categories: Array.isArray(saved.categories)
      ? saved.categories.filter(
          (name): name is string => typeof name === 'string',
        )
      : [],
    imageUrl:
      typeof saved.imageUrl === 'string' && saved.imageUrl
        ? saved.imageUrl
        : null,
    imageAlt: text(saved.imageAlt),
    blocks: saved.blocks as NewsArticle['blocks'],
    isProtected: saved.isProtected === true,
  };
}
