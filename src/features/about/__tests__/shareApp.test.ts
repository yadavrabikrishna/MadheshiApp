import { Share } from 'react-native';

import { PLAY_STORE_URL } from '../links';
import { buildShareMessage, shareApp } from '../shareApp';

afterEach(() => jest.restoreAllMocks());

describe('PLAY_STORE_URL', () => {
  it('is exactly the official Google Play listing', () => {
    expect(PLAY_STORE_URL).toBe(
      'https://play.google.com/store/apps/details?id=com.madheshi',
    );
  });
});

describe('buildShareMessage', () => {
  it('puts the Play Store address on its own line after the invitation', () => {
    expect(buildShareMessage('Hello')).toBe(`Hello\n${PLAY_STORE_URL}`);
  });
});

describe('shareApp', () => {
  it('opens the share sheet with the message only', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    expect(await shareApp('Hi')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ message: `Hi\n${PLAY_STORE_URL}` });
  });

  it('reports a closed share sheet as dismissed', async () => {
    jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.dismissedAction,
      activityType: undefined,
    });
    expect(await shareApp('Hi')).toBe('dismissed');
  });

  it('never throws when sharing fails', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('no share'));
    expect(await shareApp('Hi')).toBe('failed');
  });
});
