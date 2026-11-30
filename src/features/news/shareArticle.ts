import { Platform, Share, type ShareContent } from 'react-native';

import type { NewsArticle } from './articleTypes';

/**
 * The public article URL to share: WordPress's own `link` for the post (its
 * canonical permalink), accepted only when it is a plain http(s) URL with a host
 * and no embedded credentials. Anything else (empty, relative, `javascript:`,
 * `file:`, garbage) is rejected, so an incorrect link is never shared.
 */
export function getArticleShareUrl(link: unknown): string | null {
  if (typeof link !== 'string') {
    return null;
  }
  const value = link.trim();
  if (!/^https?:\/\//i.test(value) || /\s/.test(value)) {
    return null;
  }
  try {
    const parsed = new URL(value);
    if (
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
    ) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

/**
 * What the native share sheet receives. Android ignores `url` and only shows
 * `message`, so there the title and the link are both in the message; iOS gets
 * the link in `url` and the title as the message.
 */
export function buildShareContent(
  article: Pick<NewsArticle, 'title' | 'link'>,
  os: string = Platform.OS,
): ShareContent | null {
  const url = getArticleShareUrl(article.link);
  if (url === null) {
    return null;
  }
  const title = article.title.trim();
  if (os === 'ios') {
    return { message: title, url, title };
  }
  return { message: title ? `${title}\n${url}` : url, title };
}

export type ShareOutcome = 'shared' | 'dismissed' | 'unavailable' | 'failed';

/**
 * Opens the native share sheet. Cancelling is not an error. Never throws:
 * the caller only needs to know whether to show a message.
 */
export async function shareArticle(
  article: Pick<NewsArticle, 'title' | 'link'>,
  dialogTitle: string,
): Promise<ShareOutcome> {
  const content = buildShareContent(article);
  if (content === null) {
    return 'unavailable';
  }
  try {
    const result = await Share.share(content, { dialogTitle });
    return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
  } catch {
    return 'failed';
  }
}
