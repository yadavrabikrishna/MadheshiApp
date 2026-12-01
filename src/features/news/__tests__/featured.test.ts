import { selectFeaturedPost } from '../featured';
import type { NewsPost } from '../newsTypes';

const post = (id: number, overrides: Partial<NewsPost> = {}): NewsPost => ({
  id,
  title: `Post ${id}`,
  excerpt: '',
  date: '2026-11-20T09:30:00',
  link: `https://madheshi.com/p-${id}/`,
  imageUrl: null,
  categories: [],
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
