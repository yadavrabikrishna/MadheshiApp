/**
 * A news post as the feed UI uses it. `title` and `excerpt` are the WordPress
 * text, decoded from HTML but NEVER translated: article content keeps its
 * original (Nepali) language whatever the app language is.
 */
export interface NewsPost {
  /** WordPress post ID. Passed to Article Detail as `articleId`. */
  id: number;
  title: string;
  excerpt: string;
  /** WordPress site-local publication time, `YYYY-MM-DDTHH:mm:ss`. */
  date: string;
  /** Canonical Madheshi.com URL of the post (kept for the later share feature). */
  link: string;
  /** Featured image URL, or null when the post has none (or an unusable one). */
  imageUrl: string | null;
  /** WordPress category names as published (never translated); empty when none. */
  categories: string[];
  /** WordPress category IDs; empty on posts cached before they were kept. */
  categoryIds: number[];
  /** Author display name (`_embedded.author`), or null when WordPress did not send one. */
  author: string | null;
  /** The original publisher from the post's own `acf.source_name`; null when missing or empty. */
  sourceName: string | null;
  /** `acf.source_url` when it is an http(s) address, else null. */
  sourceUrl: string | null;
}

/** One fetched page of the feed. */
export interface NewsPage {
  posts: NewsPost[];
  /** From the `X-WP-TotalPages` header; null when the server did not send it. */
  totalPages: number | null;
  /** The 1-based WordPress page this was fetched for. */
  page: number;
  /** Page size that was requested. */
  perPage: number;
}

/** What the UI says went wrong. Raw network/client error text is never shown. */
export type NewsErrorKind = 'network' | 'server';

/** A WordPress category offered in the News selector; the name is as published. */
export interface NewsCategory {
  id: number;
  name: string;
  slug: string;
  parent: number;
  count: number;
}

/** What the feed is narrowed by; `search` is trimmed text, '' for none. */
export interface NewsFeedFilter {
  search: string;
  categoryId: number | null;
}
