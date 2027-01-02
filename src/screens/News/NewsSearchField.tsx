import { SearchField } from '../../components';
import { useTranslation } from '../../i18n';

interface NewsSearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}

export function NewsSearchField(props: NewsSearchFieldProps) {
  const { t } = useTranslation();

  return (
    <SearchField
      {...props}
      placeholder={t('news.search.placeholder')}
      accessibilityLabel={t('news.search.label')}
      clearLabel={t('news.search.clear')}
    />
  );
}
