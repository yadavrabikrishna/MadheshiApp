import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import {
  createUnavailableHistoryRepository,
  type HistoryRepository,
} from '../../storage/historyRepository';
import {
  HISTORY_CALCULATOR_TYPES,
  type HistoryCalculatorType,
  type HistoryEntry,
  type HistoryRecordInput,
} from './types';

/** One calculator's history. Each type has its own, so nothing is ever shared. */
export interface HistoryListState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  items: HistoryEntry[];
  /** The last load or change that failed; `null` when everything worked. */
  error: string | null;
}

export type CalculationHistoryState = Record<
  HistoryCalculatorType,
  HistoryListState
>;

/** Optional so existing stores need no history storage; then history reports an error. */
export interface HistoryThunkExtra {
  historyRepository?: HistoryRepository;
}

type ThunkConfig = {
  state: { calculationHistory: CalculationHistoryState };
  extra: HistoryThunkExtra;
};

const repositoryOf = (extra: HistoryThunkExtra) =>
  extra.historyRepository ??
  createUnavailableHistoryRepository(
    new Error('History storage is not available'),
  );

const emptyList = (): HistoryListState => ({
  status: 'idle',
  items: [],
  error: null,
});

const initialState = Object.fromEntries(
  HISTORY_CALCULATOR_TYPES.map(type => [type, emptyList()]),
) as CalculationHistoryState;

type Loaded = { calculatorType: HistoryCalculatorType; items: HistoryEntry[] };

export const loadHistory = createAsyncThunk<
  Loaded,
  HistoryCalculatorType,
  ThunkConfig
>('calculationHistory/load', async (calculatorType, { extra }) => ({
  calculatorType,
  items: await repositoryOf(extra).list(calculatorType),
}));

/** Stores a successful calculation (a repeat updates its entry) and reloads that list. */
export const recordCalculation = createAsyncThunk<
  Loaded,
  HistoryRecordInput,
  ThunkConfig
>('calculationHistory/record', async (input, { extra }) => {
  const repository = repositoryOf(extra);
  await repository.record(input);
  return {
    calculatorType: input.calculatorType,
    items: await repository.list(input.calculatorType),
  };
});

export const setHistoryPinned = createAsyncThunk<
  Loaded,
  { calculatorType: HistoryCalculatorType; id: string; pinned: boolean },
  ThunkConfig
>('calculationHistory/pin', async (arg, { extra }) => {
  const repository = repositoryOf(extra);
  await repository.setPinned(arg.calculatorType, arg.id, arg.pinned);
  return {
    calculatorType: arg.calculatorType,
    items: await repository.list(arg.calculatorType),
  };
});

export const deleteHistoryEntry = createAsyncThunk<
  Loaded,
  { calculatorType: HistoryCalculatorType; id: string },
  ThunkConfig
>('calculationHistory/delete', async (arg, { extra }) => {
  const repository = repositoryOf(extra);
  await repository.remove(arg.calculatorType, arg.id);
  return {
    calculatorType: arg.calculatorType,
    items: await repository.list(arg.calculatorType),
  };
});

/** Removes this calculator's unpinned entries only. */
export const clearHistory = createAsyncThunk<
  Loaded,
  HistoryCalculatorType,
  ThunkConfig
>('calculationHistory/clear', async (calculatorType, { extra }) => {
  const repository = repositoryOf(extra);
  await repository.clearUnpinned(calculatorType);
  return {
    calculatorType,
    items: await repository.list(calculatorType),
  };
});

const messageOf = (error: { message?: string }) =>
  error.message ?? 'History storage failed';

const slice = createSlice({
  name: 'calculationHistory',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder.addCase(loadHistory.pending, (state, action) => {
      state[action.meta.arg].status = 'loading';
    });
    builder.addCase(loadHistory.rejected, (state, action) => {
      state[action.meta.arg].status = 'error';
      state[action.meta.arg].error = messageOf(action.error);
    });
    const applied = [
      loadHistory,
      recordCalculation,
      setHistoryPinned,
      deleteHistoryEntry,
      clearHistory,
    ] as const;
    for (const thunk of applied) {
      builder.addCase(thunk.fulfilled, (state, action) => {
        const list = state[action.payload.calculatorType];
        list.items = action.payload.items;
        list.status = 'ready';
        list.error = null;
      });
    }
    const typeOf = (arg: unknown): HistoryCalculatorType =>
      typeof arg === 'string'
        ? (arg as HistoryCalculatorType)
        : (arg as { calculatorType: HistoryCalculatorType }).calculatorType;
    for (const thunk of [
      recordCalculation,
      setHistoryPinned,
      deleteHistoryEntry,
      clearHistory,
    ] as const) {
      builder.addCase(thunk.rejected, (state, action) => {
        state[typeOf(action.meta.arg)].error = messageOf(action.error);
      });
    }
  },
});

export const calculationHistoryReducer = slice.reducer;
