import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import {
  getArticleShareUrl,
  shareArticle,
  type NewsArticle,
} from '../../features/news';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface ShareButtonProps {
  article: NewsArticle;
}

/**
 * Opens the device's share sheet with the article title and its public
 * Madheshi.com link. Without a valid link nothing is shown (so a wrong link can
 * never be shared). Cancelling the sheet changes nothing; a failure shows a
 * localized message.
 */
export function ShareButton({ article }: ShareButtonProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (getArticleShareUrl(article.link) === null) {
    return null;
  }

  const onPress = async () => {
    setBusy(true);
    setFailed(false);
    const outcome = await shareArticle(article, t('news.share.dialogTitle'));
    if (mounted.current) {
      setBusy(false);
      setFailed(outcome === 'failed' || outcome === 'unavailable');
    }
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={t('news.share.label')}
        accessibilityState={{ busy, disabled: busy }}
        style={({ pressed }) => [
          styles.button,
          (pressed || busy) && styles.dimmed,
        ]}
      >
        <Icon
          name="share-social-outline"
          size={20}
          color={theme.colors.primary}
        />
        <Text style={styles.label}>{t('news.share.action')}</Text>
      </Pressable>
      {failed ? (
        <Text style={styles.error} accessibilityRole="alert">
          {t('news.share.error')}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrapper: { flex: 1 },
  button: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    justifyContent: 'center' as const,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  dimmed: { opacity: 0.6 },
  label: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: theme.colors.primary,
  },
  error: { marginTop: 8, fontSize: 13, color: theme.colors.error },
});
