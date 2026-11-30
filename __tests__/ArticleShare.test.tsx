/**
 * Native article sharing (Issue #94) on the real app: the Share action on
 * Article Detail, with React Native's built-in Share API spied on (no sheet
 * opens in Jest) and a FAKE WordPress API serving fixtures.
 */
import { act, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
} from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('../src/storage/database', () => ({
  openDatabase: () => {
    throw new Error('The native database must not be used in tests');
  },
}));

jest.setTimeout(60000);

let articleLink: string;

beforeEach(() => {
  articleLink = 'https://madheshi.com/the-article/';
  installFakeWordPress(({ postId }) =>
    postId === null
      ? {
          body: [makeWordPressPost(1, { title: 'Shareable fixture' })],
          totalPages: 1,
        }
      : {
          body: {
            ...makeWordPressArticle(postId, { title: 'Shareable fixture' }),
            link: articleLink,
          },
        },
  );
});

afterEach(() => jest.restoreAllMocks());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const shareButton = () =>
  screen.queryByRole('button', { name: en['news.share.label'] });

async function openArticle(
  user: Awaited<ReturnType<typeof launchApp>>['user'],
) {
  await user.press(bottomTab('News'));
  await user.press(
    await screen.findByRole('button', { name: /^Shareable fixture/ }),
  );
  await screen.findByRole('header', { name: 'Shareable fixture' });
}

describe('Share on Article Detail', () => {
  it('opens the native share sheet with the canonical URL and the title', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    const { user } = await launchApp();
    await openArticle(user);

    await user.press(shareButton()!);

    expect(share).toHaveBeenCalledTimes(1);
    const [content, options] = share.mock.calls[0];
    // Jest runs as iOS: the link is `url`. (Android's message form is unit-tested.)
    expect(content).toEqual({
      message: 'Shareable fixture',
      url: 'https://madheshi.com/the-article/',
      title: 'Shareable fixture',
    });

    expect(options).toEqual({ dialogTitle: en['news.share.dialogTitle'] });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('stays usable after the share sheet is cancelled', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.dismissedAction,
      activityType: undefined,
    });
    const { user } = await launchApp();
    await openArticle(user);

    await user.press(shareButton()!);
    await user.press(shareButton()!); // can share again
    expect(share).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(en['news.share.error'])).toBeNull();
    expect(
      screen.getByRole('button', { name: en['news.bookmark.saveLabel'] }),
    ).toBeOnTheScreen();
  });

  it('shows a localized message (no raw error) when sharing fails', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('native boom'));
    const { user } = await launchApp();
    await openArticle(user);

    await user.press(shareButton()!);
    expect(await screen.findByText(en['news.share.error'])).toBeOnTheScreen();
    expect(screen.queryByText(/native boom/)).toBeNull();
  });

  it('is not offered, and nothing is shared, when the article has no valid link', async () => {
    articleLink = ['java', 'script:alert(1)'].join('');
    const share = jest.spyOn(Share, 'share');
    const { user } = await launchApp();
    await openArticle(user);

    expect(shareButton()).toBeNull();
    expect(share).not.toHaveBeenCalled();
    // The rest of the article still works.
    expect(
      screen.getByRole('button', { name: en['news.bookmark.saveLabel'] }),
    ).toBeOnTheScreen();
  });

  it('shows the label in Nepali', async () => {
    const { user } = await launchApp();
    await openArticle(user);
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(
      await screen.findByRole('button', { name: np['news.share.label'] }),
    ).toBeOnTheScreen();
  });

  it('keeps the four tabs', async () => {
    const { user } = await launchApp();
    await openArticle(user);
    await act(async () => {});
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);
  });
});
