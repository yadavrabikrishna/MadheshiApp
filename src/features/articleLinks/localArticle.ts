import { createAsyncThunk } from '@reduxjs/toolkit';

import type { BookmarksThunkExtra } from '../bookmarks/bookmarksSlice';
import type { NewsCacheThunkExtra } from '../newsCache/newsCacheSlice';
import { isSameSlug, parseArticleUrl } from './parseArticleUrl';

/**
 * Finds the article behind a website link in what is already stored on this
 * device. Nothing is copied: the news cache and bookmarks stay the only stores.
 * Two different IDs for one link is ambiguous, so neither is chosen.
 */

type ThunkConfig = { extra: NewsCacheThunkExtra & BookmarksThunkExtra };

export interface OfflineArticle {
  articleId: number;
  /** Only the bookmark holds it, so Article Detail must read the bookmark. */
  fromSaved: boolean;
}

const linkMatches = (slug: string) => (link: string) =>
  isSameSlug(parseArticleUrl(link), slug);

/** An unreadable or missing store just has nothing to offer. */
const orNone = async (read: () => Promise<number[]> | undefined) => {
  try {
    return (await read()) ?? [];
  } catch {
    return [];
  }
};

/** IDs that Article Detail can show without the network. */
async function readableIds(extra: ThunkConfig['extra'], slug: string) {
  const matches = linkMatches(slug);
  const [cached, saved] = await Promise.all([
    orNone(() => extra.newsCacheRepository?.findArticleIds(matches)),
    orNone(() =>
      extra.bookmarksRepository
        ?.list()
        .then(entries =>
          entries.flatMap(({ article }) =>
            article && matches(article.link) ? [article.id] : [],
          ),
        ),
    ),
  ]);
  return { cached, saved };
}

const onlyId = (ids: number[]) => {
  const unique = new Set(ids);
  return unique.size === 1 ? ids[0] : null;
};

/** The one stored article that can be read offline for this slug, or null. */
export const findOfflineArticle = createAsyncThunk<
  OfflineArticle | null,
  string,
  ThunkConfig
>('articleLinks/findOfflineArticle', async (slug, { extra }) => {
  const { cached, saved } = await readableIds(extra, slug);
  const articleId = onlyId([...cached, ...saved]);
  return articleId === null
    ? null
    : { articleId, fromSaved: !cached.includes(articleId) };
});

/**
 * The one ID this device has ever seen for this slug, feed posts included. It is
 * only good for asking WordPress about a renamed article, not for reading offline.
 */
export const findKnownArticleId = createAsyncThunk<
  number | null,
  string,
  ThunkConfig
>('articleLinks/findKnownArticleId', async (slug, { extra }) => {
  const matches = linkMatches(slug);
  const [{ cached, saved }, feed] = await Promise.all([
    readableIds(extra, slug),
    orNone(() =>
      extra.newsCacheRepository
        ?.loadFeed()
        .then(posts =>
          posts.flatMap(post => (matches(post.link) ? [post.id] : [])),
        ),
    ),
  ]);
  return onlyId([...cached, ...saved, ...feed]);
});
