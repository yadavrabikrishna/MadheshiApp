import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../test-utils/createTestDatabase';
import type { HistoryRecordInput } from '../../features/calculationHistory';
import {
  createHistoryRepository,
  createUnavailableHistoryRepository,
} from '../historyRepository';
import { runMigrations } from '../migrations';

let clock = 1000;
async function openDevice(raw = createRawTestDatabase()) {
  const db = createTestDatabase(raw);
  await runMigrations(db);
  let n = 0;
  return {
    raw,
    repository: createHistoryRepository(
      db,
      () => clock,
      () => `id-${clock}-${n++}`,
    ),
  };
}

const rec = (
  calculatorType: HistoryRecordInput['calculatorType'],
  fingerprint: string,
  result: unknown = { total: fingerprint },
): HistoryRecordInput => ({
  calculatorType,
  fingerprint,
  payload: { fingerprint },
  result,
});

beforeEach(() => {
  clock = 1000;
});

describe('calculation history storage (real SQLite)', () => {
  it('stores and reads back payload, result and timestamps', async () => {
    const { repository } = await openDevice();
    const saved = await repository.record(rec('simpleInterest', 'a'));
    expect(saved).toMatchObject({
      calculatorType: 'simpleInterest',
      payload: { fingerprint: 'a' },
      result: { total: 'a' },
      pinned: false,
      pinnedAt: null,
      calculatedAt: 1000,
      createdAt: 1000,
      updatedAt: 1000,
    });
    expect(await repository.list('simpleInterest')).toEqual([saved]);
  });

  it('keeps every calculator type separate', async () => {
    const { repository } = await openDevice();
    await repository.record(rec('simpleInterest', 'same'));
    await repository.record(rec('compoundInterest', 'same'));
    await repository.record(rec('teraiLand', 'same'));
    expect((await repository.list('simpleInterest')).length).toBe(1);
    expect((await repository.list('hillLand')).length).toBe(0);

    const [simple] = await repository.list('simpleInterest');
    // Another type cannot pin or delete this entry, even with its ID.
    await repository.setPinned('compoundInterest', simple.id, true);
    await repository.remove('teraiLand', simple.id);
    expect((await repository.list('simpleInterest'))[0].pinned).toBe(false);

    await repository.clearUnpinned('compoundInterest');
    expect((await repository.list('simpleInterest')).length).toBe(1);
    expect((await repository.list('compoundInterest')).length).toBe(0);
    expect((await repository.list('teraiLand')).length).toBe(1);
  });

  it('survives an app restart', async () => {
    const first = await openDevice();
    await first.repository.record(rec('hillLand', 'x'));
    const second = await openDevice(first.raw);
    expect(
      (await second.repository.list('hillLand')).map(e => e.payload),
    ).toEqual([{ fingerprint: 'x' }]);
  });

  it('updates an identical calculation instead of duplicating it', async () => {
    const { repository } = await openDevice();
    const first = await repository.record(rec('simpleInterest', 'a', { v: 1 }));
    await repository.record(rec('simpleInterest', 'b'));
    clock = 5000;
    const again = await repository.record(rec('simpleInterest', 'a', { v: 2 }));

    expect(again.id).toBe(first.id);
    expect(again).toMatchObject({
      result: { v: 2 },
      calculatedAt: 5000,
      createdAt: 1000,
      updatedAt: 5000,
    });
    const list = await repository.list('simpleInterest');
    expect(list.length).toBe(2);
    expect(list[0].id).toBe(first.id); // moved to the top
  });

  it('keeps different inputs distinct even when the result is the same', async () => {
    const { repository } = await openDevice();
    await repository.record(rec('simpleInterest', 'in-1', { total: '100' }));
    await repository.record(rec('simpleInterest', 'in-2', { total: '100' }));
    expect((await repository.list('simpleInterest')).length).toBe(2);
  });

  it('lists pinned first, then the rest, each newest first', async () => {
    const { repository } = await openDevice();
    const a = await repository.record(rec('teraiLand', 'a'));
    clock = 2000;
    await repository.record(rec('teraiLand', 'b'));
    clock = 3000;
    const c = await repository.record(rec('teraiLand', 'c'));
    clock = 4000;
    await repository.setPinned('teraiLand', a.id, true);
    await repository.setPinned('teraiLand', c.id, true);
    expect((await repository.list('teraiLand')).map(e => e.payload)).toEqual([
      { fingerprint: 'c' },
      { fingerprint: 'a' },
      { fingerprint: 'b' },
    ]);
  });

  it('keeps a pinned entry pinned when its calculation is repeated', async () => {
    const { repository } = await openDevice();
    const a = await repository.record(rec('teraiLand', 'a'));
    await repository.setPinned('teraiLand', a.id, true);
    clock = 9000;
    const again = await repository.record(rec('teraiLand', 'a'));
    expect(again.pinned).toBe(true);
    expect(again.calculatedAt).toBe(9000);
    await repository.setPinned('teraiLand', a.id, false);
    expect((await repository.list('teraiLand'))[0]).toMatchObject({
      pinned: false,
      pinnedAt: null,
    });
  });

  it('deletes pinned and unpinned entries individually', async () => {
    const { repository } = await openDevice();
    const a = await repository.record(rec('hillLand', 'a'));
    const b = await repository.record(rec('hillLand', 'b'));
    await repository.setPinned('hillLand', a.id, true);
    await repository.remove('hillLand', a.id);
    await repository.remove('hillLand', b.id);
    expect(await repository.list('hillLand')).toEqual([]);
  });

  it('Clear All removes only unpinned entries of that calculator', async () => {
    const { repository } = await openDevice();
    const a = await repository.record(rec('hillLand', 'a'));
    await repository.record(rec('hillLand', 'b'));
    await repository.record(rec('hillLand', 'c'));
    await repository.setPinned('hillLand', a.id, true);
    expect(await repository.clearUnpinned('hillLand')).toBe(2);
    expect((await repository.list('hillLand')).map(e => e.id)).toEqual([a.id]);
  });

  it('brings back a deleted calculation as a fresh, unpinned entry', async () => {
    const { repository } = await openDevice();
    const a = await repository.record(rec('simpleInterest', 'a'));
    await repository.setPinned('simpleInterest', a.id, true);
    await repository.remove('simpleInterest', a.id);
    clock = 3000;
    const back = await repository.record(rec('simpleInterest', 'a'));
    expect(back).toMatchObject({ pinned: false, createdAt: 3000 });
    expect((await repository.list('simpleInterest')).length).toBe(1);
  });

  it('blanks the data of deleted rows and skips unreadable ones', async () => {
    const { repository, raw } = await openDevice();
    const a = await repository.record(rec('simpleInterest', 'a'));
    await repository.remove('simpleInterest', a.id);
    const row = raw
      .prepare(
        'SELECT payload, result, deleted_at, account_id FROM calculation_history',
      )
      .get() as Record<string, unknown>;
    expect(row).toEqual({
      payload: '{}',
      result: '{}',
      deleted_at: 1000,
      account_id: null,
    });
    await repository.record(rec('simpleInterest', 'b'));
    raw.exec(
      "UPDATE calculation_history SET payload = 'not json' WHERE deleted_at IS NULL",
    );
    expect(await repository.list('simpleInterest')).toEqual([]);
  });

  it('the unavailable stand-in rejects every call', async () => {
    const repository = createUnavailableHistoryRepository(new Error('down'));
    await expect(repository.list('hillLand')).rejects.toThrow('down');
    await expect(repository.clearUnpinned('hillLand')).rejects.toThrow('down');
  });
});
