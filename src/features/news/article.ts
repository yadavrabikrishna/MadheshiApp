import { parseArticleHtml } from './articleHtml';
import type { NewsArticle } from './articleTypes';
import { htmlToText, httpUrl } from './wordpress';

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
  _embedded?: {
    author?: { name?: unknown }[];
    'wp:featuredmedia'?: WordPressMedia[];
    'wp:term'?: { taxonomy?: unknown; name?: unknown }[][];
  };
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
  const categories = (embedded?.['wp:term'] ?? [])
    .flat()
    .filter(term => term?.taxonomy === 'category')
    .flatMap(term =>
      typeof term.name === 'string' && term.name ? [htmlToText(term.name)] : [],
    );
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
    categories: [...new Set(categories)],
    imageUrl: image.url,
    imageAlt: image.alt,
    blocks: parseArticleHtml(html),
    isProtected,
  };
}
