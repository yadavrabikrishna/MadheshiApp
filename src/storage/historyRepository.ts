import type {
  HistoryCalculatorType,
  HistoryEntry,
  HistoryRecordInput,
} from '../features/calculationHistory/types';
import type { SqlExecutor } from './types';

/** Version of the JSON stored in `payload` / `result`. Bump if their shape changes. */
export const HISTORY_SNAPSHOT_VERSION = 1;

/**
 * Durable storage for calculation history. Every method takes the calculator
 * type, so one calculator can never read or change another's entries. Redux
 * owns the live state; this only persists it. A future account-aware sync layer
 * can wrap or replace it behind this interface.
 */
export interface HistoryRepository {
  /** The calculator's entries: pinned first, then unpinned, each newest first. */
  list(calculatorType: HistoryCalculatorType): Promise<HistoryEntry[]>;
  /**
   * Records a calculation. If an entry with the same fingerprint exists it is
   * updated in place (new data, new timestamp, same ID, same pin state);
   * otherwise a new entry is created.
   */
  record(input: HistoryRecordInput): Promise<HistoryEntry>;
  /** Pins or unpins one entry; an ID that is not in this calculator is a no-op. */
  setPinned(
    calculatorType: HistoryCalculatorType,
    id: string,
    pinned: boolean,
  ): Promise<void>;
  /** Deletes one entry, pinned or not. */
  remove(calculatorType: HistoryCalculatorType, id: string): Promise<void>;
  /** Deletes every unpinned entry of this calculator and returns how many. */
  clearUnpinned(calculatorType: HistoryCalculatorType): Promise<number>;
}

type HistoryRow = {
  id: string;
  calculator_type: string;
  snapshot_version: number;
  payload: string;
  result: string;
  pinned: number;
  pinned_at: number | null;
  calculated_at: number;
  created_at: number;
  updated_at: number;
};

const COLUMNS = `id, calculator_type, snapshot_version, payload, result,
  pinned, pinned_at, calculated_at, created_at, updated_at`;

/** An unreadable row (bad JSON, unknown snapshot version) is skipped, never thrown. */
function parseRow(row: HistoryRow): HistoryEntry | null {
  if (row.snapshot_version !== HISTORY_SNAPSHOT_VERSION) {
    return null;
  }
  try {
    return {
      id: row.id,
      calculatorType: row.calculator_type as HistoryCalculatorType,
      payload: JSON.parse(row.payload),
      result: JSON.parse(row.result),
      pinned: row.pinned === 1,
      pinnedAt: row.pinned_at,
      calculatedAt: row.calculated_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  } catch {
    return null;
  }
}

/** A collision-resistant ID without a native or extra dependency. */
function defaultCreateId(now: number): string {
  const random = () => Math.floor(Math.random() * 0x100000000).toString(16);
  return `h-${now.toString(36)}-${random()}${random()}`;
}

export function createHistoryRepository(
  db: SqlExecutor,
  now: () => number = Date.now,
  createId: (now: number) => string = defaultCreateId,
): HistoryRepository {
  // Writes run strictly one after another in the order requested.
  let writeQueue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(write: () => Promise<T>): Promise<T> => {
    const result = writeQueue.then(write, write);
    writeQueue = result.catch(() => undefined);
    return result;
  };

  const select = async (
    where: string,
    params: (string | number)[],
  ): Promise<HistoryRow[]> => {
    const result = await db.executeAsync(
      `SELECT ${COLUMNS} FROM calculation_history WHERE ${where}`,
      params,
    );
    return (result.rows?._array ?? []) as HistoryRow[];
  };

  return {
    async list(calculatorType) {
      const rows = await select(
        `calculator_type = ? AND deleted_at IS NULL
         ORDER BY pinned DESC, calculated_at DESC, rowid DESC`,
        [calculatorType],
      );
      return rows
        .map(parseRow)
        .filter((entry): entry is HistoryEntry => entry !== null);
    },

    record({ calculatorType, fingerprint, payload, result }) {
      return enqueue(async () => {
        const at = now();
        const id = createId(at);
        const payloadJson = JSON.stringify(payload);
        const resultJson = JSON.stringify(result);
        // An identical calculation updates its row: latest data and time, same
        // ID and pin state. A tombstoned row (deleted earlier) comes back as a
        // fresh, unpinned entry.
        await db.executeAsync(
          `INSERT INTO calculation_history (
             id, calculator_type, fingerprint, snapshot_version, payload,
             result, pinned, pinned_at, calculated_at, created_at, updated_at,
             deleted_at
           ) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, NULL)
           ON CONFLICT(calculator_type, fingerprint) DO UPDATE SET
             snapshot_version = excluded.snapshot_version,
             payload = excluded.payload,
             result = excluded.result,
             calculated_at = excluded.calculated_at,
             updated_at = excluded.updated_at,
             created_at = CASE WHEN calculation_history.deleted_at IS NULL
               THEN calculation_history.created_at ELSE excluded.created_at END,
             pinned = CASE WHEN calculation_history.deleted_at IS NULL
               THEN calculation_history.pinned ELSE 0 END,
             pinned_at = CASE WHEN calculation_history.deleted_at IS NULL
               THEN calculation_history.pinned_at ELSE NULL END,
             deleted_at = NULL`,
          [
            id,
            calculatorType,
            fingerprint,
            HISTORY_SNAPSHOT_VERSION,
            payloadJson,
            resultJson,
            at,
            at,
            at,
          ],
        );
        const rows = await select(
          'calculator_type = ? AND fingerprint = ? AND deleted_at IS NULL',
          [calculatorType, fingerprint],
        );
        const entry = rows[0] ? parseRow(rows[0]) : null;
        if (!entry) {
          throw new Error('The calculation could not be saved.');
        }
        return entry;
      });
    },

    setPinned(calculatorType, id, pinned) {
      return enqueue(async () => {
        const at = now();
        await db.executeAsync(
          `UPDATE calculation_history
           SET pinned = ?, pinned_at = ?, updated_at = ?
           WHERE id = ? AND calculator_type = ? AND deleted_at IS NULL
             AND pinned != ?`,
          [
            pinned ? 1 : 0,
            pinned ? at : null,
            at,
            id,
            calculatorType,
            pinned ? 1 : 0,
          ],
        );
      });
    },

    remove(calculatorType, id) {
      return enqueue(async () => {
        const at = now();
        await db.executeAsync(
          `UPDATE calculation_history
           SET deleted_at = ?, updated_at = ?, payload = '{}', result = '{}',
               pinned = 0, pinned_at = NULL
           WHERE id = ? AND calculator_type = ? AND deleted_at IS NULL`,
          [at, at, id, calculatorType],
        );
      });
    },

    clearUnpinned(calculatorType) {
      return enqueue(async () => {
        const at = now();
        const count = await select(
          'calculator_type = ? AND pinned = 0 AND deleted_at IS NULL',
          [calculatorType],
        );
        await db.executeAsync(
          `UPDATE calculation_history
           SET deleted_at = ?, updated_at = ?, payload = '{}', result = '{}'
           WHERE calculator_type = ? AND pinned = 0 AND deleted_at IS NULL`,
          [at, at, calculatorType],
        );
        return count.length;
      });
    },
  };
}

/** Stands in when the database cannot be opened: every call rejects with the cause. */
export function createUnavailableHistoryRepository(
  cause: unknown,
): HistoryRepository {
  const fail = () => Promise.reject(cause);
  return {
    list: fail,
    record: fail,
    setPinned: fail,
    remove: fail,
    clearUnpinned: fail,
  };
}
