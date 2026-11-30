import { parseArticleHtml, safeHref } from '../articleHtml';

/** Markup in the shape WordPress (Gutenberg + classic editor) really produces. */
const GUTENBERG = `
<!-- wp:paragraph -->
<p>मधेश प्रदेश सरकारले आज <strong>नयाँ नीति</strong> सार्वजनिक गर्‍यो&hellip; <a href="https://madheshi.com/other/">थप पढ्नुहोस्</a>।</p>
<!-- /wp:paragraph -->

<!-- wp:heading -->
<h2 class="wp-block-heading">मुख्य बुँदा</h2>
<!-- /wp:heading -->

<!-- wp:list -->
<ul class="wp-block-list"><li>पहिलो बुँदा</li><li>दोस्रो <em>बुँदा</em></li></ul>
<!-- /wp:list -->

<!-- wp:image {"id":12} -->
<figure class="wp-block-image size-large"><img src="https://madheshi.com/wp-content/uploads/a.jpg" alt="बैठकको तस्बिर" width="800" height="400"/><figcaption class="wp-element-caption">बैठक &#8211; फोटो: म्याडेशी</figcaption></figure>
<!-- /wp:image -->

<!-- wp:quote -->
<blockquote class="wp-block-quote"><p>उद्धरण पाठ</p><cite>स्रोत</cite></blockquote>
<!-- /wp:quote -->
`;

describe('parseArticleHtml', () => {
  it('turns WordPress block markup into paragraphs, headings, lists, images and quotes', () => {
    const blocks = parseArticleHtml(GUTENBERG);

    expect(blocks.map(block => block.type)).toEqual([
      'paragraph',
      'heading',
      'list',
      'image',
      'quote',
    ]);
    expect(blocks[0]).toEqual({
      type: 'paragraph',
      spans: [
        { text: 'मधेश प्रदेश सरकारले आज ' },
        { text: 'नयाँ नीति', bold: true },
        { text: ' सार्वजनिक गर्‍यो… ' },
        { text: 'थप पढ्नुहोस्', href: 'https://madheshi.com/other/' },
        { text: '।' },
      ],
    });
    expect(blocks[1]).toEqual({
      type: 'heading',
      level: 2,
      spans: [{ text: 'मुख्य बुँदा' }],
    });
    expect(blocks[2]).toEqual({
      type: 'list',
      ordered: false,
      start: 1,
      items: [
        [{ type: 'paragraph', spans: [{ text: 'पहिलो बुँदा' }] }],
        [
          {
            type: 'paragraph',
            spans: [{ text: 'दोस्रो ' }, { text: 'बुँदा', italic: true }],
          },
        ],
      ],
    });
    expect(blocks[3]).toEqual({
      type: 'image',
      url: 'https://madheshi.com/wp-content/uploads/a.jpg',
      alt: 'बैठकको तस्बिर',
      width: 800,
      height: 400,
      caption: 'बैठक – फोटो: म्याडेशी',
    });
    expect(blocks[4].type).toBe('quote');
  });

  it('keeps the published wording exactly (no translation, no rewording)', () => {
    const [block] = parseArticleHtml('<p>जनकपुर &amp; बिराटनगर</p>');
    expect(block).toEqual({
      type: 'paragraph',
      spans: [{ text: 'जनकपुर & बिराटनगर' }],
    });
  });

  it('handles ordered lists with a start number and nested lists', () => {
    const [list] = parseArticleHtml(
      '<ol start="3"><li>three<ul><li>inner</li></ul></li><li>four</li></ol>',
    );
    expect(list).toMatchObject({ type: 'list', ordered: true, start: 3 });
    if (list.type !== 'list') {
      throw new Error('expected a list');
    }
    expect(list.items).toHaveLength(2);
    expect(list.items[0].map(block => block.type)).toEqual([
      'paragraph',
      'list',
    ]);
  });

  it('supports all heading levels', () => {
    const blocks = parseArticleHtml('<h1>a</h1><h3>b</h3><h6>c</h6>');
    expect(blocks.map(b => (b.type === 'heading' ? b.level : 0))).toEqual([
      1, 3, 6,
    ]);
  });

  it('splits a paragraph around an inline image and keeps line breaks', () => {
    const blocks = parseArticleHtml(
      '<p>before<br>line two<img src="https://example.test/x.png" alt="x"> after</p>',
    );
    expect(blocks.map(b => b.type)).toEqual([
      'paragraph',
      'image',
      'paragraph',
    ]);
    expect(blocks[0]).toEqual({
      type: 'paragraph',
      spans: [{ text: 'before\nline two' }],
    });
    expect(blocks[2]).toEqual({
      type: 'paragraph',
      spans: [{ text: 'after' }],
    });
  });

  it('uses the real image from a lazy-loading attribute and resolves relative URLs', () => {
    const blocks = parseArticleHtml(
      '<img src="data:image/gif;base64,R0lGOD" data-src="/wp-content/uploads/b.jpg">' +
        '<img src="//cdn.example.test/c.jpg">',
    );
    expect(blocks).toMatchObject([
      { type: 'image', url: 'https://madheshi.com/wp-content/uploads/b.jpg' },
      { type: 'image', url: 'https://cdn.example.test/c.jpg' },
    ]);
  });

  it('drops images without a usable http(s) source', () => {
    expect(
      parseArticleHtml('<img src="data:image/gif;base64,AAA"><img>'),
    ).toEqual([]);
  });

  it('drops scripts, styles and forms but keeps the text around them', () => {
    const blocks = parseArticleHtml(
      '<p>safe</p><script>alert(1)</script><style>p{}</style><form><input></form><p>text</p>',
    );
    expect(blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'safe' }] },
      { type: 'paragraph', spans: [{ text: 'text' }] },
    ]);
  });

  it('only keeps safe link targets', () => {
    // A `javascript:` link in article HTML must never become tappable.
    const unsafe = ['java', 'script:alert(1)'].join('');
    const [block] = parseArticleHtml(
      `<p><a href="${unsafe}">bad</a> <a href="/news/x">rel</a> ` +
        '<a href="mailto:a@b.test">mail</a> <a href="tel:+9779800000000">tel</a></p>',
    );
    expect(block).toEqual({
      type: 'paragraph',
      spans: [
        { text: 'bad ' },
        { text: 'rel', href: 'https://madheshi.com/news/x' },
        { text: ' ' },
        { text: 'mail', href: 'mailto:a@b.test' },
        { text: ' ' },
        { text: 'tel', href: 'tel:+9779800000000' },
      ],
    });
    expect(safeHref(['java', 'script:alert(1)'].join(''))).toBeNull();
    expect(safeHref('data:text/html,x')).toBeNull();
    expect(safeHref(undefined)).toBeNull();
  });

  it('turns an iframe into an embed link and ignores one without a source', () => {
    const blocks = parseArticleHtml(
      '<figure><iframe src="https://www.youtube.com/embed/abc"></iframe></figure><iframe></iframe>',
    );
    expect(blocks).toEqual([
      { type: 'embed', url: 'https://www.youtube.com/embed/abc' },
    ]);
  });

  it('renders code blocks, rules and table rows as text', () => {
    const blocks = parseArticleHtml(
      '<pre><code>a &lt; b\n  c</code></pre><hr>' +
        '<table><tbody><tr><th>नाम</th><th>उमेर</th></tr><tr><td>राम</td><td>३०</td></tr></tbody></table>',
    );
    expect(blocks[0]).toEqual({ type: 'code', text: 'a < b\n  c' });
    expect(blocks[1]).toEqual({ type: 'rule' });
    expect(blocks[2]).toEqual({
      type: 'paragraph',
      spans: [{ text: 'नाम | उमेर', bold: true }],
    });
    expect(blocks[3]).toEqual({
      type: 'paragraph',
      spans: [{ text: 'राम | ३०' }],
    });
  });

  it('drops empty paragraphs and non-breaking-space-only paragraphs', () => {
    expect(parseArticleHtml('<p></p><p>&nbsp;</p><p> \n </p>')).toEqual([]);
    expect(parseArticleHtml('')).toEqual([]);
  });

  it('tolerates malformed markup without throwing', () => {
    expect(() =>
      parseArticleHtml(
        '<p>open <b>bold <i>both</p></b></i> </div><li>stray<p>x',
      ),
    ).not.toThrow();
    const blocks = parseArticleHtml('<p>one<p>two');
    expect(blocks).toHaveLength(2);
    // Plain text with no tags at all is a paragraph.
    expect(parseArticleHtml('just text')).toEqual([
      { type: 'paragraph', spans: [{ text: 'just text' }] },
    ]);
  });

  it('survives absurdly deep nesting', () => {
    const deep = `${'<div>'.repeat(200)}deep text${'</div>'.repeat(200)}`;
    const blocks = parseArticleHtml(deep);
    expect(JSON.stringify(blocks)).toContain('deep text');
  });
});
