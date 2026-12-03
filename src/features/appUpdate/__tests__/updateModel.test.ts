import {
  AUTO_CHECK_INTERVAL_MS,
  CRITICAL_UPDATE_PRIORITY,
  PROMPT_SUPPRESSION_MS,
  chooseUpdateType,
  classifyUpdateInfo,
  downloadPercent,
  restoreStoredUpdateState,
  shouldAutoCheck,
  shouldShowPrompt,
  EMPTY_STORED_UPDATE_STATE,
} from '../updateModel';
import { UPDATE_AVAILABILITY, UPDATE_TYPE } from '../types';
import { infoOf } from '../../../test-utils/fakePlay';

describe('update type: only what Play allows', () => {
  it('uses FLEXIBLE for a normal update', () => {
    expect(
      chooseUpdateType(
        infoOf({
          isFlexibleUpdateAllowed: true,
          isImmediateUpdateAllowed: true,
        }),
      ),
    ).toBe(UPDATE_TYPE.FLEXIBLE);
  });

  it('uses IMMEDIATE only for a critical update that Play allows as immediate', () => {
    expect(
      chooseUpdateType(
        infoOf({
          updatePriority: CRITICAL_UPDATE_PRIORITY,
          isImmediateUpdateAllowed: true,
        }),
      ),
    ).toBe(UPDATE_TYPE.IMMEDIATE);
  });

  it('never uses IMMEDIATE for a critical update when Play does not allow it', () => {
    expect(
      chooseUpdateType(
        infoOf({
          updatePriority: 5,
          isImmediateUpdateAllowed: false,
          isFlexibleUpdateAllowed: true,
        }),
      ),
    ).toBe(UPDATE_TYPE.FLEXIBLE);
  });

  it('uses IMMEDIATE when it is the only type Play allows', () => {
    expect(
      chooseUpdateType(
        infoOf({
          isFlexibleUpdateAllowed: false,
          isImmediateUpdateAllowed: true,
        }),
      ),
    ).toBe(UPDATE_TYPE.IMMEDIATE);
  });

  it('offers nothing when Play allows neither type', () => {
    expect(
      chooseUpdateType(
        infoOf({
          isFlexibleUpdateAllowed: false,
          isImmediateUpdateAllowed: false,
        }),
      ),
    ).toBeNull();
  });
});

describe('what Play said', () => {
  it('claims an update only when Play reports one', () => {
    expect(classifyUpdateInfo(infoOf())).toMatchObject({
      kind: 'available',
      type: UPDATE_TYPE.FLEXIBLE,
      versionCode: 12,
    });
    expect(
      classifyUpdateInfo(
        infoOf({ updateAvailability: UPDATE_AVAILABILITY.NOT_AVAILABLE }),
      ),
    ).toEqual({ kind: 'upToDate' });
    expect(
      classifyUpdateInfo(
        infoOf({ updateAvailability: UPDATE_AVAILABILITY.UNKNOWN }),
      ),
    ).toEqual({ kind: 'unknown' });
    expect(
      classifyUpdateInfo(
        infoOf({ updateAvailability: UPDATE_AVAILABILITY.DEVELOPER_TRIGGERED }),
      ),
    ).toEqual({ kind: 'inProgress' });
  });

  it('reports "not allowed" when an update exists but no type is allowed', () => {
    expect(
      classifyUpdateInfo(
        infoOf({
          isFlexibleUpdateAllowed: false,
          isImmediateUpdateAllowed: false,
        }),
      ),
    ).toEqual({ kind: 'notAllowed', versionCode: 12 });
  });
});

describe('recheck interval', () => {
  const now = 10 * AUTO_CHECK_INTERVAL_MS;
  it('checks when never checked, after the interval, or when the clock went back', () => {
    expect(shouldAutoCheck(EMPTY_STORED_UPDATE_STATE, now)).toBe(true);
    expect(
      shouldAutoCheck(
        {
          ...EMPTY_STORED_UPDATE_STATE,
          lastCheckedAt: now - AUTO_CHECK_INTERVAL_MS,
        },
        now,
      ),
    ).toBe(true);
    expect(
      shouldAutoCheck(
        { ...EMPTY_STORED_UPDATE_STATE, lastCheckedAt: now + 5 },
        now,
      ),
    ).toBe(true);
  });
  it('does not check again inside the interval', () => {
    expect(
      shouldAutoCheck(
        { ...EMPTY_STORED_UPDATE_STATE, lastCheckedAt: now - 1000 },
        now,
      ),
    ).toBe(false);
  });
});

describe('prompt suppression', () => {
  const now = 100 * PROMPT_SUPPRESSION_MS;
  const stored = (versionCode: number, ago: number) => ({
    ...EMPTY_STORED_UPDATE_STATE,
    dismissed: { versionCode, at: now - ago },
  });
  it('shows a never-dismissed update', () => {
    expect(
      shouldShowPrompt(
        EMPTY_STORED_UPDATE_STATE,
        { versionCode: 5, priority: 0 },
        now,
      ),
    ).toBe(true);
  });
  it('hides the same version after "Later" until the period passes', () => {
    expect(
      shouldShowPrompt(stored(5, 1000), { versionCode: 5, priority: 0 }, now),
    ).toBe(false);
    expect(
      shouldShowPrompt(
        stored(5, PROMPT_SUPPRESSION_MS),
        { versionCode: 5, priority: 0 },
        now,
      ),
    ).toBe(true);
  });
  it('shows a newer version at once, and never hides a critical update', () => {
    expect(
      shouldShowPrompt(stored(5, 1000), { versionCode: 6, priority: 0 }, now),
    ).toBe(true);
    expect(
      shouldShowPrompt(stored(5, 1000), { versionCode: 5, priority: 4 }, now),
    ).toBe(true);
  });
  it('treats a dismissal from the future (clock change) as expired', () => {
    expect(
      shouldShowPrompt(stored(5, -1000), { versionCode: 5, priority: 0 }, now),
    ).toBe(true);
  });
});

describe('stored state and progress', () => {
  it('restores field by field and ignores garbage', () => {
    expect(restoreStoredUpdateState(null)).toEqual(EMPTY_STORED_UPDATE_STATE);
    expect(restoreStoredUpdateState('x')).toEqual(EMPTY_STORED_UPDATE_STATE);
    expect(
      restoreStoredUpdateState({
        lastCheckedAt: 5,
        dismissed: { versionCode: 'a', at: 1 },
        startedVersionCode: 9,
      }),
    ).toEqual({ lastCheckedAt: 5, dismissed: null, startedVersionCode: 9 });
  });
  it('computes whole-percent progress, or null when the size is unknown', () => {
    expect(downloadPercent(250, 1000)).toBe(25);
    expect(downloadPercent(2000, 1000)).toBe(100);
    expect(downloadPercent(5, 0)).toBeNull();
  });
});
