import {
  HOME_FEATURED_NEWS_LIMIT,
  HOME_LATEST_NEWS_LIMIT,
  selectFeaturedPost,
  selectFeaturedPosts,
  selectLatestPosts,
} from '../featured';
import type { NewsPost } from '../newsTypes';

const post = (id: number, overrides: Partial<NewsPost> = {}): NewsPost => ({
  id,
  title: `Post ${id}`,
  excerpt: '',
  date: '2026-11-20T09:30:00',
  link: `https://madheshi.com/p-${id}/`,
  imageUrl: null,
  categories: [],
  categoryIds: [],
  author: null,
  sourceName: null,
  sourceUrl: null,
  ...overrides,
});

describe('selectFeaturedPost', () => {
  it('returns the first (latest) post of the feed', () => {
    expect(selectFeaturedPost([post(3), post(2), post(1)])?.id).toBe(3);
  });

  it('does not need an image or a category', () => {
    expect(
      selectFeaturedPost([post(1, { imageUrl: null, categories: [] })])?.id,
    ).toBe(1);
  });

  it('skips posts without a title or a usable ID, keeping feed order', () => {
    const posts = [
      post(9, { title: '' }),
      post(8, { title: '   ' }),
      post(0),
      post(-1),
      post(1.5),
      post(7),
      post(6),
    ];
    expect(selectFeaturedPost(posts)?.id).toBe(7);
  });

  it('is null for an empty feed or when no post is suitable', () => {
    expect(selectFeaturedPost([])).toBeNull();
    expect(selectFeaturedPost([post(1, { title: '' })])).toBeNull();
  });

  it('does not reorder or change the feed, and keeps the title as published', () => {
    const posts = [post(2, { title: 'मधेश' }), post(1)];
    const copy = [...posts];
    expect(selectFeaturedPost(posts)?.title).toBe('मधेश');
    expect(posts).toEqual(copy);
  });
});

describe('selectLatestPosts', () => {
  const feed = [10, 9, 8, 7, 6, 5, 4].map(id => post(id));

  it('takes the posts after the featured one, newest first, at most five', () => {
    const featured = selectFeaturedPost(feed);
    expect(selectLatestPosts(feed, featured).map(p => p.id)).toEqual([
      9, 8, 7, 6, 5,
    ]);
    expect(HOME_LATEST_NEWS_LIMIT).toBe(5);
  });

  it('never includes the featured post, even when its ID repeats later in the feed', () => {
    const posts = [post(3), post(2), post(3), post(1)];
    expect(
      selectLatestPosts(posts, selectFeaturedPost(posts)).map(p => p.id),
    ).toEqual([2, 1]);
  });

  it('skips unsuitable posts and duplicate IDs, and honours a smaller limit', () => {
    const posts = [post(5), post(0), post(4, { title: ' ' }), post(3), post(3)];
    expect(
      selectLatestPosts(posts, selectFeaturedPost(posts), 3).map(p => p.id),
    ).toEqual([3]);
    expect(
      selectLatestPosts(feed, selectFeaturedPost(feed), 2).map(p => p.id),
    ).toEqual([9, 8]);
  });

  it('is empty when there is only the featured post or no posts', () => {
    expect(selectLatestPosts([post(1)], post(1))).toEqual([]);
    expect(selectLatestPosts([], null)).toEqual([]);
  });
});

describe('selectFeaturedPosts', () => {
  it('returns the first four suitable posts, newest first', () => {
    const posts = [6, 5, 4, 3, 2, 1].map(id => post(id));
    expect(selectFeaturedPosts(posts).map(p => p.id)).toEqual([6, 5, 4, 3]);
    expect(HOME_FEATURED_NEWS_LIMIT).toBe(4);
  });

  it('skips unsuitable posts and repeated IDs, and copes with small feeds', () => {
    const posts = [post(9, { title: '' }), post(0), post(7), post(7), post(5)];
    expect(selectFeaturedPosts(posts).map(p => p.id)).toEqual([7, 5]);
    expect(selectFeaturedPosts([])).toEqual([]);
  });
});

describe('selectLatestPosts after several featured posts', () => {
  it('excludes every featured post', () => {
    const posts = [7, 6, 5, 4, 3, 2].map(id => post(id));
    const featured = selectFeaturedPosts(posts);
    expect(selectLatestPosts(posts, featured).map(p => p.id)).toEqual([3, 2]);
  });
});
