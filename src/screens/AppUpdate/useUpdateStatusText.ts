import { downloadPercent } from '../../features/appUpdate';
import { useTranslation } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import { useAppSelector } from '../../store';

const STATUS_KEYS = {
  idle: 'update.status.idle',
  checking: 'update.status.checking',
  upToDate: 'update.status.upToDate',
  available: 'update.status.available',
  starting: 'update.status.starting',
  downloading: 'update.status.downloadingUnknown',
  downloaded: 'update.status.downloaded',
  installing: 'update.status.installing',
  installed: 'update.status.installed',
  inProgress: 'update.status.inProgress',
  notAllowed: 'update.status.notAllowed',
  cancelled: 'update.status.cancelled',
  failed: 'update.status.failed',
  notEligible: 'update.status.notEligible',
  unsupported: 'update.status.unsupported',
  error: 'update.status.error',
} as const satisfies Record<string, TranslationKey>;

/** The one-line, localized description of the current update state. */
export function useUpdateStatusText(): string {
  const { t, formatDigits } = useTranslation();
  const { status, available, progress } = useAppSelector(s => s.appUpdate);
  const percent = progress
    ? downloadPercent(progress.bytesDownloaded, progress.totalBytes)
    : null;
  if (status === 'downloading' && percent !== null) {
    return t('update.status.downloading').replace(
      '{percent}',
      formatDigits(String(percent)),
    );
  }
  const text = t(STATUS_KEYS[status]);
  return available && status === 'available'
    ? text.replace('{version}', formatDigits(String(available.versionCode)))
    : text;
}
