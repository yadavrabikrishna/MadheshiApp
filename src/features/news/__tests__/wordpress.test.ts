import { makeWordPressPost } from '../../../test-utils/fakeWordPress';
import { formatPostDate } from '../formatPostDate';
import { htmlToText, mapWordPressPost } from '../wordpress';

describe('htmlToText', () => {
  it('strips tags and decodes entities without changing the wording', () => {
    expect(htmlToText('<p>मधेशी &#8211; समाचार&hellip;</p>\n')).toBe(
      'मधेशी – समाचार…',
    );
    expect(htmlToText('Tom &amp; Jerry &#x2019;s &quot;x&quot;')).toBe(
      'Tom & Jerry ’s "x"',
    );
  });

  it('joins paragraphs with a space and collapses whitespace', () => {
    expect(htmlToText('<p>One</p>\n<p>Two</p>')).toBe('One Two');
    expect(htmlToText('  a \n\n b  ')).toBe('a b');
  });

  it('leaves unknown entities as they are', () => {
    expect(htmlToText('a &unknownthing; b')).toBe('a &unknownthing; b');
  });
});

describe('mapWordPressPost', () => {
  it('maps the fields the feed needs and keeps the WordPress ID', () => {
    const post = mapWordPressPost(
      makeWordPressPost(42, {
        title: 'शीर्षक &amp; थप',
        excerpt: '<p>सार</p>',
      }),
    );
    expect(post).toEqual({
      id: 42,
      title: 'शीर्षक & थप',
      excerpt: 'सार',
      date: '2026-11-20T09:30:00',
      link: 'https://example.test/post-42/',
      imageUrl: 'https://example.test/images/42.jpg',
      categories: [],
      categoryIds: [],
      author: null,
      sourceName: null,
      sourceUrl: null,
    });
  });

  it('reads category names (not tags) from the embedded terms, as published', () => {
    const raw = makeWordPressPost(1, {
      categories: ['राजनीति', 'Sports &amp; Games'],
    });
    expect(mapWordPressPost(raw)?.categories).toEqual([
      'राजनीति',
      'Sports & Games',
    ]);
  });

  it('has no categories when none are embedded or the terms are malformed', () => {
    expect(mapWordPressPost(makeWordPressPost(1))?.categories).toEqual([]);
    expect(
      mapWordPressPost({
        ...makeWordPressPost(1),
        _embedded: { 'wp:term': 'x' },
      })?.categories,
    ).toEqual([]);
  });

  it('gives imageUrl null when there is no featured image', () => {
    expect(
      mapWordPressPost(makeWordPressPost(1, { imageUrl: null }))?.imageUrl,
    ).toBeNull();
  });

  it('ignores a non-http image URL and falls back to the original source', () => {
    const raw = makeWordPressPost(1);
    const media = raw._embedded?.['wp:featuredmedia']?.[0] as {
      media_details: { sizes: Record<string, unknown> };
      source_url: string;
    };
    media.media_details.sizes = {
      medium_large: { source_url: 'ftp://example.test/x.jpg' },
    };
    media.source_url = 'https://example.test/original.jpg';
    expect(mapWordPressPost(raw)?.imageUrl).toBe(
      'https://example.test/original.jpg',
    );
    media.source_url = 'not a url';
    expect(mapWordPressPost(raw)?.imageUrl).toBeNull();
  });

  it('rejects entries without a positive integer ID', () => {
    for (const bad of [null, 'x', {}, { id: '5' }, { id: 0 }, { id: 1.5 }]) {
      expect(mapWordPressPost(bad)).toBeNull();
    }
  });

  it('tolerates missing title, excerpt and date', () => {
    expect(mapWordPressPost({ id: 3 })).toEqual({
      id: 3,
      title: '',
      excerpt: '',
      date: '',
      link: '',
      imageUrl: null,
      categories: [],
      categoryIds: [],
      author: null,
      sourceName: null,
      sourceUrl: null,
    });
  });

  describe('author and original source (feed)', () => {
    const SOURCE = {
      source_name: 'दावानल संवाददाता',
      source_url: 'https://dawanal.com/2026/12/08/21140/',
    };

    it("reads the embedded author and the post's own acf source fields", () => {
      expect(
        mapWordPressPost(
          makeWordPressPost(5, { author: 'रवि यादव &amp; टोली', acf: SOURCE }),
        ),
      ).toMatchObject({
        author: 'रवि यादव & टोली',
        sourceName: 'दावानल संवाददाता',
        sourceUrl: 'https://dawanal.com/2026/12/08/21140/',
      });
    });

    it('has no source for missing, false, empty-array or blank-name acf, and never guesses one', () => {
      for (const acf of [undefined, false, [], { source_name: '  ' }]) {
        expect(
          mapWordPressPost(makeWordPressPost(5, { acf, author: 'Desk' })),
        ).toMatchObject({ sourceName: null, sourceUrl: null });
      }
    });

    it('keeps the name as plain text when the address is not a web address', () => {
      for (const source_url of [undefined, '', 'dawanal.com', 'ftp://x.y/z']) {
        expect(
          mapWordPressPost(
            makeWordPressPost(5, {
              acf: { source_name: 'दावानल', source_url },
            }),
          ),
        ).toMatchObject({ sourceName: 'दावानल', sourceUrl: null });
      }
    });
  });
});

describe('formatPostDate', () => {
  it('formats the calendar date in English without a time-zone shift', () => {
    expect(formatPostDate('2026-11-20T23:59:59', 'en')).toBe('Nov 20, 2026');
    expect(formatPostDate('2026-01-01T00:00:00', 'en')).toBe('Jan 1, 2026');
  });

  it('shows Devanagari digits in Nepali', () => {
    expect(formatPostDate('2026-11-20T09:30:00', 'np')).toMatch(/[०-९]/);
    expect(formatPostDate('2026-11-20T09:30:00', 'np')).not.toMatch(/[0-9]/);
  });

  it('returns an empty string for a missing or invalid date', () => {
    expect(formatPostDate('', 'en')).toBe('');
    expect(formatPostDate('yesterday', 'np')).toBe('');
  });
});
