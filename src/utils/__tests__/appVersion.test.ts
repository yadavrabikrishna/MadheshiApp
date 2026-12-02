jest.mock('../../../package.json', () => ({ version: '9.8.7' }), {
  virtual: false,
});

import { getAppVersion } from '../appVersion';

describe('getAppVersion', () => {
  it('returns the version from the package configuration, not a typed-in value', () => {
    expect(getAppVersion()).toBe('9.8.7');
  });
});
