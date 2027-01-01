/** The hand-off with the Android native module present (mocked). */
import { Linking } from 'react-native';

import NativeExternalBrowser from '../specs/NativeExternalBrowser';
import { openExternalLink } from '../src/features/about/openExternalLink';
import { openInBrowser } from '../src/features/articleLinks';

jest.mock('../specs/NativeExternalBrowser', () => ({
  __esModule: true,
  default: { open: jest.fn() },
}));

const open = jest.mocked(NativeExternalBrowser!.open);

beforeEach(() => {
  open.mockReset().mockResolvedValue(true);
  jest
    .spyOn(Linking, 'openURL')
    .mockClear()
    .mockResolvedValue(undefined as never);
});

afterEach(() => jest.restoreAllMocks());

it('uses the browser module and never Linking', async () => {
  await expect(openInBrowser('https://madheshi.com/about/')).resolves.toBe(
    true,
  );
  expect(open).toHaveBeenCalledWith('https://madheshi.com/about/');
  expect(Linking.openURL).not.toHaveBeenCalled();
});

it('reports failure without falling back to Linking', async () => {
  open.mockRejectedValue(new Error('nope'));
  await expect(openInBrowser('https://madheshi.com/about/')).resolves.toBe(
    false,
  );
  expect(Linking.openURL).not.toHaveBeenCalled();
});

it('opens the Privacy Policy link in the browser', async () => {
  await openExternalLink('https://madheshi.com/privacy-policy/');
  expect(open).toHaveBeenCalledTimes(1);
  expect(Linking.openURL).not.toHaveBeenCalled();
});

it('leaves other external links to the system', async () => {
  await openExternalLink('https://t.me/madheshi_p2');
  expect(Linking.openURL).toHaveBeenCalledWith('https://t.me/madheshi_p2');
  expect(open).not.toHaveBeenCalled();
});
