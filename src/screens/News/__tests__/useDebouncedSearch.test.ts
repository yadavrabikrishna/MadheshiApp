import { act, renderHook } from '@testing-library/react-native';

import { SEARCH_DEBOUNCE_MS, useDebouncedSearch } from '../useDebouncedSearch';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

it('searches 450 ms after typing stops, and clears at once', async () => {
  expect(SEARCH_DEBOUNCE_MS).toBe(450);
  const { result } = await renderHook(() => useDebouncedSearch());
  const type = (text: string) => act(async () => result.current.setText(text));

  await type('fl');
  await wait(300);
  await type('flood ');
  await wait(449);
  expect(result.current.search).toBe('');
  await wait(1);
  expect(result.current.search).toBe('flood');

  await type('');
  expect(result.current.search).toBe('');
});

it('applies the text at once when flushed', async () => {
  const { result } = await renderHook(() => useDebouncedSearch());
  await act(async () => result.current.setText('rain'));
  await act(async () => result.current.flush());
  expect(result.current.search).toBe('rain');
});
