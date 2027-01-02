/**
 * The offline transitions of `useNewsFeed`, on a real store with a FAKE
 * WordPress API. A render budget turns a render loop into a failure instead of
 * running out of memory.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import { createAppStore } from '../../../store';
import { createUnavailablePreferencesRepository } from '../../../storage';
import {
  installFakeWordPress,
  makeWordPressPost,
} from '../../../test-utils/fakeWordPress';
import { useNewsFeed } from '../useNewsFeed';

jest.mock('../../../storage/database', () => ({
  openDatabase: () => {
    throw new Error('The native database must not be used in tests');
  },
}));

const RENDER_BUDGET = 60;

let mode: 'online' | 'offline';
/** Fail only requests for a second page. */
let dropNextPage: boolean;

beforeEach(() => {
  mode = 'online';
  dropNextPage = false;
  // Every reading differs, as it can on a device.
  let clock = 1_000_000;
  jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1));
});

afterEach(() => jest.restoreAllMocks());

async function setup(search: string) {
  const fetchMock = installFakeWordPress(({ page }) =>
    mode === 'offline' || (dropNextPage && page > 1)
      ? 'network-error'
      : { body: [makeWordPressPost(page)], totalPages: 2 },
  );
  const store = createAppStore({
    preferencesRepository: createUnavailablePreferencesRepository(new Error()),
    getSystemTheme: () => 'light',
  });
  const renders = { count: 0 };
  const hook = await renderHook(
    (props: { search: string }) => {
      renders.count += 1;
      if (renders.count > RENDER_BUDGET) {
        throw new Error('render loop');
      }
      return useNewsFeed({ search: props.search });
    },
    {
      initialProps: { search },
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider store={store}>{children}</Provider>
      ),
    },
  );
  const requests = () => fetchMock.mock.calls.length;
  return { ...hook, renders, requests };
}

const pause = () =>
  act(async () => new Promise(resolve => setTimeout(resolve, 100)));

it('settles when offline: one request and no further renders', async () => {
  mode = 'offline';
  const { result, renders, requests } = await setup('flood');
  await waitFor(() => expect(result.current.isOfflineResults).toBe(true));
  await pause();
  const settled = renders.count;
  await pause();
  expect(renders.count).toBe(settled);
  expect(requests()).toBe(1);
});

// The loop this guards against was here: the latest-news query is never
// skipped, so it stays "unreachable" across renders.
it('settles when the latest news is unreachable', async () => {
  mode = 'offline';
  const { renders, requests } = await setup('');
  await pause();
  const settled = renders.count;
  await pause();
  expect(renders.count).toBe(settled);
  expect(requests()).toBe(1);
});

it.each([
  ['retry', 'retry' as const],
  ['pull-to-refresh', 'refresh' as const],
])('asks once per %s and comes back online', async (_name, action) => {
  mode = 'offline';
  const { result, requests } = await setup('flood');
  await waitFor(() => expect(result.current.isOfflineResults).toBe(true));

  await act(async () => result.current[action]());
  await pause();
  expect(result.current.isOfflineResults).toBe(true);
  expect(requests()).toBe(2);

  mode = 'online';
  await act(async () => result.current[action]());
  await waitFor(() => expect(result.current.status).toBe('ready'));
  expect(result.current.isOfflineResults).toBe(false);
  expect(result.current.posts.map(post => post.id)).toEqual([1]);
  expect(requests()).toBe(3);
});

it('still asks for a new search after only a next page failed', async () => {
  dropNextPage = true;
  const { result, rerender, requests } = await setup('flood');
  await waitFor(() => expect(result.current.status).toBe('ready'));
  await act(async () => result.current.loadMore());
  await waitFor(() => expect(result.current.loadMoreFailed).toBe(true));

  await rerender({ search: 'rain' });
  await pause();
  expect(requests()).toBe(3);
  expect(result.current.isOfflineResults).toBe(false);
  expect(result.current.status).toBe('ready');
});
