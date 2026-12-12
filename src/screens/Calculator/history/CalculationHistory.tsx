import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Button, ExpandableSection, Icon } from '../../../components';
import {
  clearHistory,
  deleteHistoryEntry,
  loadHistory,
  selectHistory,
  setHistoryPinned,
  type HistoryCalculatorType,
  type HistoryEntry,
} from '../../../features/calculationHistory';
import { useTranslation } from '../../../i18n';
import { useAppDispatch, useAppSelector } from '../../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../../theme';

interface CalculationHistoryProps {
  /** Whose history this is: the only list it ever reads or changes. */
  calculatorType: HistoryCalculatorType;
  /** One line describing an entry (already localized), or null if unreadable. */
  summarize: (entry: HistoryEntry) => string | null;
  /**
   * The entry's full original inputs and result, drawn with the calculator's
   * own result component (so Copy, Share and Save Image are the existing
   * ones). It must not touch the calculator's current inputs.
   */
  renderResult?: (entry: HistoryEntry) => ReactNode;
  /**
   * When given, tapping an entry calls this (for example to restore it into the
   * calculator) instead of expanding it, and `renderResult` is not used.
   */
  onSelect?: (entry: HistoryEntry) => void;
  /** Keep the open list compact: a fixed maximum height that scrolls. */
  scrollable?: boolean;
  /**
   * The compact layout (used by the Basic Calculator): oldest entry first with
   * the list scrolled to the newest, no pinning and no time on entries, and a
   * small Clear All button in the header instead of a row under the list.
   * Off, the section is the one the four other calculators use.
   */
  compact?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const formatTime = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

/**
 * The one reusable history section. A calculator screen passes its type and
 * how to summarize and render an entry; everything else (loading, pin, delete,
 * Clear All with confirmation, ordering) is the same for every calculator.
 */
export function CalculationHistory({
  calculatorType,
  summarize,
  renderResult,
  onSelect,
  scrollable = false,
  compact = false,
}: CalculationHistoryProps) {
  const { t, formatDigits } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector(
    selectHistory(calculatorType),
  );
  const [open, setOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    dispatch(loadHistory(calculatorType));
  }, [dispatch, calculatorType]);

  // Compact history has no pins; the repository gives newest first, so it is
  // reversed to read oldest to newest.
  const pinned = compact ? [] : items.filter(item => item.pinned);
  const recent = compact
    ? [...items].reverse()
    : items.filter(item => !item.pinned);
  const testId = `history-${calculatorType}`;

  const row = (entry: HistoryEntry) => {
    const expanded = openId === entry.id;
    const summary = summarize(entry);
    return (
      <View key={entry.id} style={styles.entry} testID={`${testId}-entry`}>
        <View style={styles.entryHeader}>
          <Pressable
            style={styles.entryMain}
            onPress={() => {
              if (onSelect) {
                if (summary !== null) {
                  onSelect(entry);
                }
                return;
              }
              setOpenId(expanded ? null : entry.id);
            }}
            accessibilityRole="button"
            accessibilityState={onSelect ? undefined : { expanded }}
            accessibilityLabel={summary ?? t('history.unreadable')}
            testID={`${testId}-entry-toggle`}
          >
            <Text style={styles.summary}>
              {summary ?? t('history.unreadable')}
            </Text>
            {compact ? null : (
              <Text style={styles.time}>
                {formatDigits(formatTime(entry.calculatedAt))}
              </Text>
            )}
          </Pressable>
          {compact ? null : (
            <Pressable
              onPress={() =>
                dispatch(
                  setHistoryPinned({
                    calculatorType,
                    id: entry.id,
                    pinned: !entry.pinned,
                  }),
                )
              }
              accessibilityRole="button"
              accessibilityLabel={
                entry.pinned ? t('history.unpinLabel') : t('history.pinLabel')
              }
              hitSlop={8}
              style={styles.iconButton}
              testID={`${testId}-pin`}
            >
              <Icon
                name={entry.pinned ? 'pin' : 'pin-outline'}
                size={20}
                color={theme.colors.textSecondary}
              />
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              if (expanded) {
                setOpenId(null);
              }
              dispatch(deleteHistoryEntry({ calculatorType, id: entry.id }));
            }}
            accessibilityRole="button"
            accessibilityLabel={t('history.deleteLabel')}
            hitSlop={8}
            style={styles.iconButton}
            testID={`${testId}-delete`}
          >
            <Icon
              name="trash-outline"
              size={20}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        </View>
        {expanded && summary !== null && renderResult
          ? renderResult(entry)
          : null}
      </View>
    );
  };

  const confirmRow = (
    <View style={styles.confirm}>
      <Text style={styles.summary}>{t('history.clearConfirm')}</Text>
      <View style={styles.confirmRow}>
        <Button
          label={t('history.clearConfirmNo')}
          onPress={() => setConfirming(false)}
        />
        <Button
          variant="primary"
          label={t('history.clearConfirmYes')}
          onPress={() => {
            setConfirming(false);
            dispatch(clearHistory(calculatorType));
          }}
        />
      </View>
    </View>
  );
  const clearControl = confirming ? (
    confirmRow
  ) : (
    <Button label={t('history.clearAll')} onPress={() => setConfirming(true)} />
  );

  return (
    <ExpandableSection
      title={t('history.title')}
      expanded={open}
      onToggle={() => setOpen(value => !value)}
      headerAccessory={
        compact && items.length > 0 ? (
          <Pressable
            onPress={() => {
              setOpen(true);
              setConfirming(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('history.clearAll')}
            hitSlop={8}
            style={styles.iconButton}
            testID={`${testId}-clear`}
          >
            <Icon
              name="trash-bin-outline"
              size={20}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ) : undefined
      }
      testID={testId}
    >
      {compact && confirming ? confirmRow : null}
      {error ? (
        <Text style={styles.error}>
          {status === 'error'
            ? t('history.loadError')
            : t('history.actionError')}
        </Text>
      ) : null}
      {items.length === 0 ? (
        <Text style={styles.empty}>{t('history.empty')}</Text>
      ) : (
        <ListContainer
          scrollable={scrollable}
          style={styles.list}
          scrollRef={scrollRef}
          stickToEnd={compact}
        >
          {pinned.length > 0 ? (
            <>
              <Text style={styles.heading}>{t('history.pinnedHeading')}</Text>
              {pinned.map(row)}
            </>
          ) : null}
          {recent.length > 0 ? (
            <>
              {pinned.length > 0 ? (
                <Text style={styles.heading}>{t('history.recentHeading')}</Text>
              ) : null}
              {recent.map(row)}
            </>
          ) : null}
          {!compact && recent.length > 0 ? clearControl : null}
        </ListContainer>
      )}
    </ExpandableSection>
  );
}

const scrollBoxStyle = { maxHeight: 170 };

/** The list, optionally in a compact, scrollable box (nested scrolling enabled). */
function ListContainer({
  scrollable,
  style,
  scrollRef,
  stickToEnd,
  children,
}: {
  scrollable: boolean;
  style: object;
  scrollRef: RefObject<ScrollViewInstance | null>;
  stickToEnd: boolean;
  children: ReactNode;
}) {
  return scrollable ? (
    <ScrollView
      ref={scrollRef}
      onContentSizeChange={() => {
        if (stickToEnd) {
          scrollRef.current?.scrollToEnd({ animated: false });
        }
      }}
      style={scrollBoxStyle}
      contentContainerStyle={style}
      nestedScrollEnabled
      keyboardShouldPersistTaps="always"
      testID="history-scroll"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={style}>{children}</View>
  );
}

const createStyles = (theme: AppTheme) => ({
  list: { gap: 8 },
  heading: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: theme.colors.textSecondary,
  },
  entry: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 8,
    gap: 8,
  },
  entryHeader: { flexDirection: 'row' as const, alignItems: 'center' as const },
  entryMain: { flex: 1, minWidth: 0 },
  iconButton: { padding: 8 },
  summary: { fontSize: 14, color: theme.colors.text },
  time: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  empty: { fontSize: 14, color: theme.colors.textSecondary },
  error: { fontSize: 13, color: theme.colors.error, marginBottom: 8 },
  confirm: { gap: 8 },
  confirmRow: { flexDirection: 'row' as const, gap: 8 },
});
