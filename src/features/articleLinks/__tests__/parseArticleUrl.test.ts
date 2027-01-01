import { readFileSync } from 'node:fs';

import {
  isSameSlug,
  NON_ARTICLE_SLUGS,
  parseArticleUrl,
} from '../parseArticleUrl';

describe('parseArticleUrl', () => {
  it.each([
    ['https://madheshi.com/some-story/', 'some-story'],
    ['https://madheshi.com/some-story', 'some-story'],
    ['HTTPS://Madheshi.com/some-story/?utm_source=fb#top', 'some-story'],
    ['https://madheshi.com/%E0%A4%AE%E0%A4%A7%E0%A5%87%E0%A4%B6/', 'मधेश'],
    // Same shape as an article: only WordPress can tell these apart.
    ['https://madheshi.com/about/', 'about'],
  ])('accepts %s as a candidate', (url, slug) => {
    expect(parseArticleUrl(url)).toBe(slug);
  });

  it.each([
    'http://madheshi.com/a/',
    'https://www.madheshi.com/a/',
    'https://madheshi.com.evil.test/a/',
    'https://evil.test/https://madheshi.com/a/',
    'https://user@madheshi.com/a/',
    'https://madheshi.com:8443/a/',
    'https://madheshi.com/',
    'https://madheshi.com/?p=12',
    'https://madheshi.com/nepal/madhesh/',
    'https://madheshi.com/tag/bara/',
    'https://madheshi.com/a/feed/',
    'https://madheshi.com/sitemap.xml',
    'https://madheshi.com/%2e%2e/',
    'https://madheshi.com/%2Fabout/',
    'https://madheshi.com/%E0%A4/',
    '',
    null,
  ])('rejects %s', url => {
    expect(parseArticleUrl(url)).toBeNull();
  });

  it('compares encoded WordPress slugs with decoded ones', () => {
    expect(isSameSlug('%e0%a4%ae', 'म')).toBe(true);
    expect(isSameSlug('story-2', 'story')).toBe(false);
    expect(isSameSlug(5, 'story')).toBe(false);
  });
});

describe('website/assetlinks.json', () => {
  const [statement] = JSON.parse(
    readFileSync('website/assetlinks.json', 'utf8'),
  );
  const rules: { '/': string; exclude?: boolean }[] =
    statement.relation_extensions['delegate_permission/common.handle_all_urls']
      .dynamic_app_link_components;

  it('excludes the same paths the app sends to the browser', () => {
    expect(rules.filter(rule => rule.exclude).map(rule => rule['/'])).toEqual(
      NON_ARTICLE_SLUGS.flatMap(slug => [`/${slug}`, `/${slug}/`]),
    );
  });

  it('ends with the only including rule, because the first match wins', () => {
    expect(rules.filter(rule => !rule.exclude)).toEqual([{ '/': '*' }]);
    expect(rules[rules.length - 1]).toEqual({ '/': '*' });
  });
});
