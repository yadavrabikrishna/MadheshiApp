import { useEffect } from 'react';
import { AppState, Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components';
import {
  checkForUpdates,
  completeUpdate,
  downloadPercent,
  flowResultReceived,
  getPlayUpdates,
  hydrateAppUpdate,
  installEventReceived,
  postponeUpdate,
  restartPromptClosed,
  startUpdateNow,
  UPDATE_TYPE,
} from '../../features/appUpdate';
import { useTranslation } from '../../i18n';
import { useAppDispatch, useAppSelector } from '../../store';
import { useThemedStyles, type AppTheme } from '../../theme';

/**
 * The bottom tab bar's height on Android, without the system inset (React
 * Navigation's default). This host is outside the tab navigator, so it cannot
 * read it from there; a test compares it with the rendered tab bar.
 */
const TAB_BAR_HEIGHT = 49;
/** Space between the progress banner and the tab bar. */
const PROGRESS_GAP = 12;
/** Space between the progress banner and the screen's sides. */
const PROGRESS_MARGIN = 16;

/**
 * Runs the Google Play update flow for the whole app and shows its dialogs.
 * It loads what was remembered, checks once at startup and again when the app
 * returns to the foreground (both throttled and quiet, see `checkForUpdates`),
 * and listens to Play's download events. Without Play (iOS, Jest, an incomplete
 * build) it does nothing visible.
 */
export function AppUpdateHost() {
  const dispatch = useAppDispatch();
  const { t, formatDigits } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { prompt, available, status, progress } = useAppSelector(
    s => s.appUpdate,
  );

  useEffect(() => {
    const unsubscribe = getPlayUpdates().subscribe({
      onInstallEvent: event => dispatch(installEventReceived(event)),
      onFlowResult: result => dispatch(flowResultReceived(result)),
    });
    let active = true;
    dispatch(hydrateAppUpdate()).then(() => {
      if (active) {
        dispatch(checkForUpdates({ manual: false }));
      }
    });
    const appState = AppState.addEventListener('change', next => {
      if (next === 'active') {
        dispatch(checkForUpdates({ manual: false }));
      }
    });
    return () => {
      active = false;
      appState.remove();
      unsubscribe();
    };
  }, [dispatch]);

  const version = available ? formatDigits(String(available.versionCode)) : '';
  const percent = progress
    ? downloadPercent(progress.bytesDownloaded, progress.totalBytes)
    : null;

  return (
    <>
      <Modal
        visible={prompt === 'update' && available !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          dispatch(postponeUpdate());
        }}
      >
        <View style={styles.backdrop}>
          <View
            style={styles.dialog}
            accessibilityViewIsModal
            testID="update-prompt"
          >
            <Text style={styles.title} accessibilityRole="header">
              {t('update.prompt.title')}
            </Text>
            <Text style={styles.body}>
              {t(
                available?.type === UPDATE_TYPE.IMMEDIATE
                  ? 'update.prompt.bodyImmediate'
                  : 'update.prompt.body',
              ).replace('{version}', version)}
            </Text>
            <View style={styles.actions}>
              <Button
                label={t('update.prompt.later')}
                onPress={() => {
                  dispatch(postponeUpdate());
                }}
                fill
              />
              <Button
                label={t('update.prompt.updateNow')}
                variant="primary"
                onPress={() => {
                  dispatch(startUpdateNow());
                }}
                fill
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={prompt === 'restart'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          dispatch(restartPromptClosed());
        }}
      >
        <View style={styles.backdrop}>
          <View
            style={styles.dialog}
            accessibilityViewIsModal
            testID="update-restart-prompt"
          >
            <Text style={styles.title} accessibilityRole="header">
              {t('update.restart.title')}
            </Text>
            <Text style={styles.body}>{t('update.restart.body')}</Text>
            <View style={styles.actions}>
              <Button
                label={t('update.prompt.later')}
                onPress={() => dispatch(restartPromptClosed())}
                fill
              />
              <Button
                label={t('update.restart.now')}
                variant="primary"
                onPress={() => {
                  dispatch(completeUpdate());
                }}
                fill
              />
            </View>
          </View>
        </View>
      </Modal>

      {status === 'downloading' ? (
        <View
          style={[
            styles.progress,
            {
              left: PROGRESS_MARGIN + insets.left,
              right: PROGRESS_MARGIN + insets.right,
              bottom: insets.bottom + TAB_BAR_HEIGHT + PROGRESS_GAP,
            },
          ]}
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          testID="update-progress"
        >
          <Text style={styles.progressText}>
            {percent === null
              ? t('update.status.downloadingUnknown')
              : t('update.progress.label').replace(
                  '{percent}',
                  formatDigits(String(percent)),
                )}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${percent ?? 0}%` }]} />
          </View>
        </View>
      ) : null}
    </>
  );
}

const createStyles = (theme: AppTheme) => ({
  backdrop: {
    flex: 1,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  dialog: {
    gap: 12,
    padding: 20,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: { fontSize: 18, fontWeight: '700' as const, color: theme.colors.text },
  body: { fontSize: 15, lineHeight: 22, color: theme.colors.text },
  actions: { flexDirection: 'row' as const, gap: 10, marginTop: 4 },
  progress: {
    position: 'absolute' as const,
    gap: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  progressText: { fontSize: 14, color: theme.colors.text },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden' as const,
    backgroundColor: theme.colors.border,
  },
  fill: { height: 6, backgroundColor: theme.colors.primary },
});
