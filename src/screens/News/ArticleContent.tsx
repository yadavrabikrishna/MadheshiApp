import { memo, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  Text,
  View,
  type ImageLoadEvent,
} from 'react-native';

import {
  isArticleCandidate,
  isSiteUrl,
} from '../../features/articleLinks/parseArticleUrl';
import { openInBrowser } from '../../features/articleLinks/openInBrowser';
import type { ContentBlock, InlineSpan } from '../../features/news';
import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';

function openUrl(url: string) {
  // A website page that is not an article would only come back to this app.
  if (isSiteUrl(url) && !isArticleCandidate(url)) {
    openInBrowser(url);
    return;
  }
  // A link that cannot be opened (no handler, no browser) is simply a no-op.
  Linking.openURL(url).catch(() => undefined);
}

interface ArticleImageProps {
  url: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  testID: string;
  /** Rounded corners for the featured image. */
  rounded?: boolean;
}

/**
 * An article image at full content width. Its height follows the picture's own
 * proportions (from the HTML size, then from the loaded image); a picture that
 * fails to load disappears instead of leaving a broken box.
 */
export function ArticleImage({
  url,
  alt,
  width,
  height,
  testID,
  rounded,
}: ArticleImageProps) {
  const styles = useThemedStyles(createStyles);
  const [aspectRatio, setAspectRatio] = useState(
    width && height ? width / height : 16 / 9,
  );
  const [failed, setFailed] = useState(false);

  if (failed) {
    return null;
  }
  return (
    <Image
      testID={testID}
      source={{ uri: url }}
      style={[styles.image, { aspectRatio }, rounded && styles.rounded]}
      resizeMode="cover"
      accessible={alt.length > 0}
      accessibilityLabel={alt || undefined}
      onLoad={(event: ImageLoadEvent) => {
        const { width: w, height: h } = event.nativeEvent.source;
        if (w > 0 && h > 0) {
          setAspectRatio(w / h);
        }
      }}
      onError={() => setFailed(true)}
    />
  );
}

function Spans({ spans }: { spans: InlineSpan[] }) {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      {spans.map((span, index) => (
        <Text
          key={index}
          style={[
            span.bold && styles.bold,
            span.italic && styles.italic,
            span.code && styles.inlineCode,
            span.href !== undefined && styles.link,
          ]}
          onPress={span.href ? () => openUrl(span.href as string) : undefined}
          accessibilityRole={span.href ? 'link' : undefined}
        >
          {span.text}
        </Text>
      ))}
    </>
  );
}

function Block({ block }: { block: ContentBlock }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);

  switch (block.type) {
    case 'paragraph':
      return (
        <Text style={styles.paragraph} selectable>
          <Spans spans={block.spans} />
        </Text>
      );
    case 'heading':
      return (
        <Text
          style={[styles.heading, headingSize[block.level]]}
          accessibilityRole="header"
          selectable
        >
          <Spans spans={block.spans} />
        </Text>
      );
    case 'list':
      return (
        <View style={styles.list}>
          {block.items.map((item, index) => (
            <View key={index} style={styles.listItem}>
              <Text style={styles.marker}>
                {block.ordered ? `${block.start + index}.` : '•'}
              </Text>
              <View style={styles.listBody}>
                {item.map((child, childIndex) => (
                  <Block key={childIndex} block={child} />
                ))}
              </View>
            </View>
          ))}
        </View>
      );
    case 'quote':
      return (
        <View style={styles.quote}>
          {block.blocks.map((child, index) => (
            <Block key={index} block={child} />
          ))}
        </View>
      );
    case 'image':
      return (
        <View style={styles.figure}>
          <ArticleImage
            url={block.url}
            alt={block.alt}
            width={block.width}
            height={block.height}
            testID="article-content-image"
          />
          {block.caption ? (
            <Text style={styles.caption}>{block.caption}</Text>
          ) : null}
        </View>
      );
    case 'code':
      return (
        <View style={styles.codeBlock}>
          <Text style={styles.codeText} selectable>
            {block.text}
          </Text>
        </View>
      );
    case 'rule':
      return <View style={styles.rule} />;
    case 'embed':
      return (
        <Pressable
          onPress={() => openUrl(block.url)}
          accessibilityRole="link"
          accessibilityLabel={t('news.article.openEmbed')}
          style={styles.embed}
        >
          <Text style={styles.embedText}>{t('news.article.openEmbed')}</Text>
        </Pressable>
      );
  }
}

interface ArticleContentProps {
  blocks: ContentBlock[];
}

/** The article body: WordPress content rendered with plain React Native components. */
function ArticleContentComponent({ blocks }: ArticleContentProps) {
  return (
    <View>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </View>
  );
}

export const ArticleContent = memo(ArticleContentComponent);

const headingSize = {
  1: { fontSize: 26, lineHeight: 36 },
  2: { fontSize: 23, lineHeight: 33 },
  3: { fontSize: 20, lineHeight: 30 },
  4: { fontSize: 18, lineHeight: 28 },
  5: { fontSize: 17, lineHeight: 26 },
  6: { fontSize: 16, lineHeight: 24 },
} as const;

const createStyles = (theme: AppTheme) => ({
  paragraph: {
    fontSize: 17,
    lineHeight: 28,
    marginBottom: 16,
    color: theme.colors.text,
  },
  heading: {
    fontWeight: '700' as const,
    marginTop: 8,
    marginBottom: 12,
    color: theme.colors.text,
  },
  bold: { fontWeight: '700' as const },
  italic: { fontStyle: 'italic' as const },
  inlineCode: {
    fontFamily: 'monospace',
    backgroundColor: theme.colors.surface,
  },
  link: {
    color: theme.colors.primary,
    textDecorationLine: 'underline' as const,
  },
  list: { marginBottom: 8 },
  listItem: { flexDirection: 'row' as const },
  marker: {
    width: 28,
    fontSize: 17,
    lineHeight: 28,
    color: theme.colors.textSecondary,
  },
  listBody: { flex: 1 },
  quote: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    paddingLeft: 14,
    marginBottom: 16,
  },
  figure: { marginBottom: 16 },
  image: { width: '100%' as const, backgroundColor: theme.colors.surface },
  rounded: { borderRadius: 12 },
  caption: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic' as const,
    color: theme.colors.textSecondary,
  },
  codeBlock: {
    padding: 12,
    marginBottom: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  codeText: { fontFamily: 'monospace', fontSize: 14, color: theme.colors.text },
  rule: {
    height: 1,
    marginVertical: 16,
    backgroundColor: theme.colors.border,
  },
  embed: {
    minHeight: 48,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  embedText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: theme.colors.primary,
  },
});
