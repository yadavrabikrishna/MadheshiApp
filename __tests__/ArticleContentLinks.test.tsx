/** Links inside an article's text, with the browser hand-off mocked. */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { openInBrowser } from '../src/features/articleLinks/openInBrowser';
import { ArticleContent } from '../src/screens/News/ArticleContent';

jest.mock('../src/features/articleLinks/openInBrowser', () => ({
  openInBrowser: jest.fn(async () => true),
}));

// Only the link behaviour is under test, not the translated embed label.
jest.mock('../src/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../src/theme', () => ({
  useThemedStyles: () => ({}),
}));

beforeEach(() => {
  jest.mocked(openInBrowser).mockClear();
  jest
    .spyOn(Linking, 'openURL')
    .mockClear()
    .mockResolvedValue(undefined as never);
});

const press = async (href: string) => {
  await render(<ArticleContent blocks={[{ type: 'embed', url: href }]} />);
  await fireEvent.press(screen.getByRole('link'));
};

it.each([
  'https://madheshi.com/',
  'https://madheshi.com/society/',
  'https://madheshi.com/privacy-policy/',
  'https://madheshi.com/tag/bara/',
])('opens the website page %s in the browser', async href => {
  await press(href);
  expect(openInBrowser).toHaveBeenCalledWith(href);
  expect(Linking.openURL).not.toHaveBeenCalled();
});

it.each([
  'https://madheshi.com/some-article/',
  'https://example.test/society/',
])('leaves %s to the system', async href => {
  await press(href);
  expect(Linking.openURL).toHaveBeenCalledWith(href);
  expect(openInBrowser).not.toHaveBeenCalled();
});
