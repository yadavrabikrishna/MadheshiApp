/** A run of article text with its inline formatting. */
export interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  /** An http(s), mailto or tel link; other link schemes are dropped. */
  href?: string;
}

/**
 * WordPress article HTML as plain, serializable blocks the app can render with
 * ordinary React Native components (no WebView, no HTML library). The text is
 * exactly what was published.
 */
export type ContentBlock =
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; spans: InlineSpan[] }
  | { type: 'list'; ordered: boolean; start: number; items: ContentBlock[][] }
  | { type: 'quote'; blocks: ContentBlock[] }
  | {
      type: 'image';
      url: string;
      alt: string;
      width: number | null;
      height: number | null;
      caption: string;
    }
  | { type: 'code'; text: string }
  | { type: 'rule' }
  /** An embedded player/frame (video, tweet...), offered as a link. */
  | { type: 'embed'; url: string };

/** The full article for the Article Detail screen. */
export interface NewsArticle {
  /** WordPress post ID. */
  id: number;
  title: string;
  /** WordPress site-local publication time, `YYYY-MM-DDTHH:mm:ss`. */
  date: string;
  link: string;
  /** Author display name, or null when WordPress did not provide it. */
  author: string | null;
  /**
   * The original publisher, exactly as WordPress supplied it in `acf.source_name`
   * (null when missing or empty). Never inferred from anything else.
   */
  sourceName: string | null;
  /** `acf.source_url`: an http(s) address of the original article, else null. */
  sourceUrl: string | null;
  /** Names of the categories the post is filed under (shown, not browsable). */
  categories: string[];
  imageUrl: string | null;
  imageAlt: string;
  blocks: ContentBlock[];
  /** The post is password protected: WordPress sends no usable content. */
  isProtected: boolean;
}

/** What the UI says went wrong. Raw error text is never shown. */
export type ArticleErrorKind = 'network' | 'notFound' | 'server';
