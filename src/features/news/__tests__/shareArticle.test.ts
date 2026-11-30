import { Share } from 'react-native';

import {
  buildShareContent,
  getArticleShareUrl,
  shareArticle,
} from '../shareArticle';

const SCRIPT_URL = ['java', 'script:alert(1)'].join('');

const article = {
  title: 'मधेशको समाचार',
  link: 'https://madheshi.com/some-post/',
};

afterEach(() => jest.restoreAllMocks());

describe('getArticleShareUrl', () => {
  it('accepts a public http(s) permalink as published', () => {
    expect(getArticleShareUrl('https://madheshi.com/a-post/')).toBe(
      'https://madheshi.com/a-post/',
    );
    expect(getArticleShareUrl('  https://madheshi.com/?p=12  ')).toBe(
      'https://madheshi.com/?p=12',
    );
    expect(getArticleShareUrl('http://madheshi.com/x')).toBe(
      'http://madheshi.com/x',
    );
  });

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['missing', undefined],
    ['not a string', 42],
    ['relative', '/some-post/'],
    ['script scheme', SCRIPT_URL],
    ['file:', 'file:///etc/passwd'],
    ['app deep link', 'madheshi://article/1'],
    ['no host', 'https://'],
    ['credentials', 'https://user:pw@madheshi.com/x'],
    ['contains spaces', 'https://madheshi.com/a b'],
  ])('rejects %s', (_name, value) => {
    expect(getArticleShareUrl(value)).toBeNull();
  });
});

describe('buildShareContent', () => {
  it('Android: title and link together in the message (url is ignored there)', () => {
    expect(buildShareContent(article, 'android')).toEqual({
      message: 'मधेशको समाचार\nhttps://madheshi.com/some-post/',
      title: 'मधेशको समाचार',
    });
  });

  it('iOS: the link goes in url, the title is the message', () => {
    expect(buildShareContent(article, 'ios')).toEqual({
      message: 'मधेशको समाचार',
      url: 'https://madheshi.com/some-post/',
      title: 'मधेशको समाचार',
    });
  });

  it('shares only the link when the title is empty', () => {
    expect(
      buildShareContent({ title: '  ', link: article.link }, 'android'),
    ).toEqual({ message: 'https://madheshi.com/some-post/', title: '' });
  });

  it('returns nothing when the link is missing or invalid', () => {
    expect(buildShareContent({ title: 'x', link: '' }, 'android')).toBeNull();
    expect(
      buildShareContent({ title: 'x', link: SCRIPT_URL }, 'ios'),
    ).toBeNull();
  });
});

describe('shareArticle', () => {
  it('opens the native share sheet with the article content', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    expect(await shareArticle(article, 'Share article')).toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
    const [content, options] = share.mock.calls[0];
    expect(JSON.stringify(content)).toContain(
      'https://madheshi.com/some-post/',
    );
    expect(JSON.stringify(content)).toContain('मधेशको समाचार');
    expect(options).toEqual({ dialogTitle: 'Share article' });
  });

  it('treats cancelling the sheet as a normal outcome', async () => {
    jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.dismissedAction,
      activityType: undefined,
    });
    expect(await shareArticle(article, 'x')).toBe('dismissed');
  });

  it('reports a share failure instead of throwing', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('boom'));
    expect(await shareArticle(article, 'x')).toBe('failed');
  });

  it('does not open the sheet without a valid link', async () => {
    const share = jest.spyOn(Share, 'share');
    expect(await shareArticle({ title: 'x', link: '' }, 'x')).toBe(
      'unavailable',
    );
    expect(share).not.toHaveBeenCalled();
  });
});
