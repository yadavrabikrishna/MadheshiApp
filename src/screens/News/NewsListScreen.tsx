import { ScreenPlaceholder } from '../../components';
import { useTranslation } from '../../i18n';

/**
 * The News list destination. Articles arrive with the WordPress feed issue; until
 * then this shows a placeholder and no article is selectable.
 */
export function NewsListScreen() {
  const { t } = useTranslation();

  return (
    <ScreenPlaceholder
      title={t('news.list.title')}
      description={t('screens.news.description')}
      iconName="newspaper-outline"
    />
  );
}
