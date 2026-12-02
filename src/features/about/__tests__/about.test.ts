import Clipboard from '@react-native-clipboard/clipboard';
import { Linking } from 'react-native';

import { installFakeClipboard } from '../../../test-utils/fakeClipboard';
import { ABOUT_LINKS } from '../links';
import { isSafeExternalUrl, openExternalLink } from '../openExternalLink';

beforeEach(() => jest.mocked(Linking.openURL).mockClear());
afterEach(() => jest.restoreAllMocks());

describe('ABOUT_LINKS', () => {
  it('lists the seven destinations in the approved order, with the supplied URLs exactly', () => {
    expect(ABOUT_LINKS.map(({ id, url }) => [id, url])).toEqual([
      ['website', 'https://madheshi.com'],
      ['facebook', 'https://www.facebook.com/madheship2/'],
      ['instagram', 'https://www.instagram.com/madheshi.p2'],
      ['tiktok', 'https://www.tiktok.com/@madheshi.p2'],
      ['whatsapp', 'https://www.whatsapp.com/channel/0029VbDSGWYCMY0B9OzxwA3I'],
      ['telegram', 'https://t.me/madheshi_p2'],
      [
        'viber',
        'https://invite.viber.com/?g2=AQB9JnudLwbmelcObENidwwHF%2BBG%2FSRaJVq5puCuTbNgKz9PlOoxekiIV7EpcoF7',
      ],
    ]);
  });

  it('gives every platform its own icon and its own label', () => {
    expect(new Set(ABOUT_LINKS.map(link => link.icon)).size).toBe(7);
    expect(ABOUT_LINKS.map(link => link.label)).toEqual([
      'Website',
      'Facebook',
      'Instagram',
      'TikTok',
      'WhatsApp',
      'Telegram',
      'Viber',
    ]);
    expect(Object.fromEntries(ABOUT_LINKS.map(l => [l.id, l.icon]))).toEqual({
      website: 'globe-outline',
      facebook: 'logo-facebook',
      instagram: 'logo-instagram',
      tiktok: 'logo-tiktok',
      whatsapp: 'logo-whatsapp',
      telegram: 'paper-plane',
      viber: 'chatbubble-ellipses',
    });
  });

  it('gives every social platform its official brand color (TikTok is white on dark) and the website none', () => {
    expect(
      Object.fromEntries(ABOUT_LINKS.map(l => [l.id, l.brandColor])),
    ).toEqual({
      website: null,
      facebook: { light: '#1877F2', dark: '#1877F2' },
      instagram: { light: '#E4405F', dark: '#E4405F' },
      tiktok: { light: '#000000', dark: '#FFFFFF' },
      whatsapp: { light: '#25D366', dark: '#25D366' },
      telegram: { light: '#26A5E4', dark: '#26A5E4' },
      viber: { light: '#7360F2', dark: '#7360F2' },
    });
  });

  it('only ever uses safe https addresses', () => {
    ABOUT_LINKS.forEach(link => expect(isSafeExternalUrl(link.url)).toBe(true));
  });
});

describe('isSafeExternalUrl', () => {
  it.each([
    'https://madheshi.com',
    'https://t.me/madheshi_p2',
    'https://invite.viber.com/?g2=a%2Bb',
  ])('accepts %s', url => expect(isSafeExternalUrl(url)).toBe(true));

  it.each([
    'http://madheshi.com',
    ['java', 'script:alert(1)'].join(''),
    'intent://scan#Intent;end',
    'tel:+9779800000000',
    'file:///etc/passwd',
    'https://',
    'https:// madheshi.com',
    'https://madheshi.com/a b',
    ' https://madheshi.com',
    'madheshi.com',
    '',
  ])('rejects %p', url => expect(isSafeExternalUrl(url)).toBe(false));
});

describe('openExternalLink', () => {
  it('passes the address to the system exactly as given and reports it opened', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    for (const link of ABOUT_LINKS) {
      expect(await openExternalLink(link.url)).toBe('opened');
      expect(openURL).toHaveBeenLastCalledWith(link.url);
    }
    expect(openURL).toHaveBeenCalledTimes(7);
  });

  it('never passes an unsafe address on', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    expect(await openExternalLink('http://madheshi.com')).toBe('blocked');
    expect(await openExternalLink('tel:123')).toBe('blocked');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('copies the address when nothing on the device can open it', async () => {
    installFakeClipboard('working');
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    expect(await openExternalLink('https://t.me/madheshi_p2')).toBe('copied');
    expect(Clipboard.setString).toHaveBeenCalledWith(
      'https://t.me/madheshi_p2',
    );
  });

  it('reports failure when it can neither open nor copy, and never throws', async () => {
    installFakeClipboard('silentFailure');
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    await expect(openExternalLink('https://t.me/madheshi_p2')).resolves.toBe(
      'failed',
    );
  });
});
