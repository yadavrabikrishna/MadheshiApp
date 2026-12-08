import { Linking } from 'react-native';

import { installFakeClipboard } from '../../../test-utils/fakeClipboard';
import { CONTACT_EMAIL } from '../links';
import { isSafeEmailAddress, openEmailLink } from '../openEmailLink';

beforeEach(() => jest.mocked(Linking.openURL).mockReset().mockResolvedValue());
afterEach(() => jest.restoreAllMocks());

describe('CONTACT_EMAIL', () => {
  it('is exactly the official contact address', () => {
    expect(CONTACT_EMAIL).toBe('madheshi.p2@gmail.com');
    expect(isSafeEmailAddress(CONTACT_EMAIL)).toBe(true);
  });
});

describe('isSafeEmailAddress', () => {
  it.each(['a@b.co', 'madheshi.p2@gmail.com'])('accepts %s', address =>
    expect(isSafeEmailAddress(address)).toBe(true),
  );
  it.each([
    '',
    'no-at-sign',
    'a@b',
    'a b@c.com',
    'a@b.com?subject=x',
    'a@b.com,c@d.com',
    'a@b.com&bcc=x@y.com',
  ])('rejects %j', address => expect(isSafeEmailAddress(address)).toBe(false));
});

describe('openEmailLink', () => {
  it('opens the email app with a plain mailto link', async () => {
    expect(await openEmailLink(CONTACT_EMAIL)).toBe('opened');
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith(
      'mailto:madheshi.p2@gmail.com',
    );
  });

  it('never passes on something that is not a plain address', async () => {
    expect(await openEmailLink('a@b.com?bcc=x@y.com')).toBe('blocked');
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('copies the address when no email app can open it', async () => {
    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    expect(await openEmailLink(CONTACT_EMAIL)).toBe('copied');
  });

  it('reports failure, without throwing, when it can be neither opened nor copied', async () => {
    installFakeClipboard('silentFailure');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    expect(await openEmailLink(CONTACT_EMAIL)).toBe('failed');
  });
});
