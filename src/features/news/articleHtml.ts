import type { ContentBlock, InlineSpan } from './articleTypes';
import { decodeEntities } from './wordpress';

const SITE_ORIGIN = 'https://madheshi.com';
const MAX_DEPTH = 24;

interface ElementNode {
  tag: string;
  attrs: Record<string, string>;
  children: HtmlNode[];
}
type HtmlNode = ElementNode | string;

const isElement = (node: HtmlNode): node is ElementNode =>
  typeof node !== 'string';

const VOID_TAGS = new Set([
  'br',
  'img',
  'hr',
  'input',
  'meta',
  'link',
  'source',
  'wbr',
]);
const SKIPPED_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'svg',
  'form',
]);
const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'nav',
  'figure',
  'figcaption',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'hr',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'iframe',
  'video',
  'audio',
  'img',
  'dl',
  'dt',
  'dd',
]);
/** Opening one of these ends an open element of the same group (HTML's implied end tags). */
const IMPLIED_CLOSE: Record<string, string[]> = {
  p: ['p'],
  li: ['li'],
  dt: ['dt', 'dd'],
  dd: ['dt', 'dd'],
  tr: ['tr'],
  td: ['td', 'th'],
  th: ['td', 'th'],
};

const TAG_PATTERN =
  /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9]*)\s*>|<([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTRIBUTE_PATTERN =
  /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function parseAttributes(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of source.matchAll(ATTRIBUTE_PATTERN)) {
    attrs[match[1].toLowerCase()] = decodeEntities(
      match[2] ?? match[3] ?? match[4] ?? '',
    );
  }
  return attrs;
}

/** A forgiving HTML -> tree parser: unknown/unclosed/stray tags never throw. */
function parseHtml(html: string): ElementNode {
  const root: ElementNode = { tag: '#root', attrs: {}, children: [] };
  const stack: ElementNode[] = [root];
  const top = () => stack[stack.length - 1];
  let last = 0;

  const pushText = (text: string) => {
    if (text) {
      top().children.push(text);
    }
  };

  for (const match of html.matchAll(TAG_PATTERN)) {
    pushText(html.slice(last, match.index));
    last = (match.index ?? 0) + match[0].length;

    if (match[0].startsWith('<!--')) {
      continue;
    }
    if (match[1] !== undefined) {
      // Closing tag: close up to the nearest open element of that name, else ignore it.
      const tag = match[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const tag = match[2].toLowerCase();
    const element: ElementNode = {
      tag,
      attrs: parseAttributes(match[3] ?? ''),
      children: [],
    };
    const closes = IMPLIED_CLOSE[tag];
    if (closes) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (closes.includes(stack[i].tag)) {
          stack.length = i;
          break;
        }
        // Do not reach across a list/table/quote boundary.
        if (['ul', 'ol', 'table', 'blockquote', 'div'].includes(stack[i].tag)) {
          break;
        }
      }
    }
    top().children.push(element);
    if (!VOID_TAGS.has(tag) && match[4] !== '/') {
      stack.push(element);
    }
  }
  pushText(html.slice(last));
  return root;
}

/** Resolves a URL from the article; only http(s) results are usable. */
function resolveHttpUrl(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const url = value.trim();
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  if (url.startsWith('//')) {
    return `https:${url}`;
  }
  if (url.startsWith('/')) {
    return `${SITE_ORIGIN}${url}`;
  }
  return null;
}

/** Link targets the app opens: http(s) (also relative to Madheshi.com), mailto and tel. */
export function safeHref(value: string | undefined): string | null {
  const url = value?.trim();
  if (url && /^(mailto|tel):/i.test(url)) {
    return url;
  }
  return resolveHttpUrl(url);
}

function imageSource(attrs: Record<string, string>): string | null {
  // Lazy-loading plugins put a tiny `data:` placeholder in `src` and the real URL in `data-*`.
  return (
    resolveHttpUrl(attrs.src) ??
    resolveHttpUrl(attrs['data-src']) ??
    resolveHttpUrl(attrs['data-lazy-src']) ??
    resolveHttpUrl(attrs['data-orig-file'])
  );
}

const dimension = (value: string | undefined): number | null => {
  const number = value ? Number.parseInt(value, 10) : NaN;
  return Number.isFinite(number) && number > 0 ? number : null;
};

interface InlineStyle {
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
}

function appendSpan(spans: InlineSpan[], text: string, style: InlineStyle) {
  if (!text) {
    return;
  }
  const previous = spans[spans.length - 1];
  if (
    previous &&
    previous.bold === style.bold &&
    previous.italic === style.italic &&
    previous.code === style.code &&
    previous.href === style.href
  ) {
    previous.text += text;
    return;
  }
  spans.push({ text, ...style });
}

/** Tidies a paragraph's spans: collapse whitespace, trim the edges, drop empty ones. */
function normalizeSpans(spans: InlineSpan[]): InlineSpan[] {
  const out: InlineSpan[] = [];
  for (const span of spans) {
    const text = span.text
      .replace(/[ \t\r\f\v]*\n[ \t\r\f\v]*/g, '\n')
      .replace(/[ \t\r\f\v]+/g, ' ');
    appendSpan(out, text, {
      bold: span.bold,
      italic: span.italic,
      code: span.code,
      href: span.href,
    });
  }
  // Collapse a space that follows a space or a line break, across span edges.
  for (let i = 0; i < out.length; i++) {
    const before = i === 0 ? '\n' : out[i - 1].text.slice(-1);
    if ((before === ' ' || before === '\n') && out[i].text.startsWith(' ')) {
      out[i] = { ...out[i], text: out[i].text.slice(1) };
    }
  }
  const cleaned = out.filter(span => span.text !== '');
  if (cleaned.length) {
    const first = cleaned[0];
    cleaned[0] = { ...first, text: first.text.replace(/^[ \n]+/, '') };
    const lastIndex = cleaned.length - 1;
    cleaned[lastIndex] = {
      ...cleaned[lastIndex],
      text: cleaned[lastIndex].text.replace(/[ \n]+$/, ''),
    };
  }
  return cleaned.filter(span => span.text !== '');
}

const spansText = (spans: InlineSpan[]) =>
  spans.map(span => span.text).join('');

function elementText(node: HtmlNode): string {
  if (!isElement(node)) {
    return decodeEntities(node);
  }
  if (SKIPPED_TAGS.has(node.tag)) {
    return '';
  }
  if (node.tag === 'br') {
    return '\n';
  }
  return node.children.map(elementText).join('');
}

class Converter {
  private blocks: ContentBlock[];
  private spans: InlineSpan[] = [];

  constructor(blocks: ContentBlock[]) {
    this.blocks = blocks;
  }

  flush() {
    const spans = normalizeSpans(this.spans);
    this.spans = [];
    if (spans.length) {
      this.blocks.push({ type: 'paragraph', spans });
    }
  }

  push(block: ContentBlock) {
    this.flush();
    this.blocks.push(block);
  }

  children(nodes: HtmlNode[], style: InlineStyle, depth: number) {
    for (const node of nodes) {
      this.node(node, style, depth);
    }
  }

  private node(node: HtmlNode, style: InlineStyle, depth: number) {
    if (!isElement(node)) {
      appendSpan(this.spans, decodeEntities(node), style);
      return;
    }
    const { tag } = node;
    if (SKIPPED_TAGS.has(tag)) {
      return;
    }
    if (depth > MAX_DEPTH) {
      // Absurdly deep markup: keep the text, drop the structure.
      appendSpan(this.spans, elementText(node), style);
      return;
    }

    switch (tag) {
      case 'br':
        appendSpan(this.spans, '\n', style);
        return;
      case 'strong':
      case 'b':
        this.children(node.children, { ...style, bold: true }, depth + 1);
        return;
      case 'em':
      case 'i':
      case 'cite':
        this.children(node.children, { ...style, italic: true }, depth + 1);
        return;
      case 'code':
      case 'kbd':
      case 'samp':
        this.children(node.children, { ...style, code: true }, depth + 1);
        return;
      case 'a': {
        const href = safeHref(node.attrs.href);
        this.children(
          node.children,
          href ? { ...style, href } : style,
          depth + 1,
        );
        return;
      }
      case 'img':
        this.image(node, '');
        return;
      case 'hr':
        this.push({ type: 'rule' });
        return;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        this.flush();
        this.heading(node, Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6, depth);
        return;
      case 'ul':
      case 'ol':
        this.list(node, depth);
        return;
      case 'blockquote': {
        this.flush();
        const inner: ContentBlock[] = [];
        const child = new Converter(inner);
        child.children(node.children, {}, depth + 1);
        child.flush();
        if (inner.length) {
          this.blocks.push({ type: 'quote', blocks: inner });
        }
        return;
      }
      case 'pre': {
        const text = elementText(node).replace(/^\n+|\s+$/g, '');
        if (text) {
          this.push({ type: 'code', text });
        }
        return;
      }
      case 'figure':
        this.figure(node, depth);
        return;
      case 'iframe':
      case 'video':
      case 'audio':
      case 'embed': {
        const source =
          resolveHttpUrl(node.attrs.src) ??
          resolveHttpUrl(
            node.children
              .filter(isElement)
              .find(child => child.tag === 'source')?.attrs.src,
          );
        if (source) {
          this.push({ type: 'embed', url: source });
        }
        return;
      }
      case 'table':
        this.table(node);
        return;
      default:
        if (BLOCK_TAGS.has(tag)) {
          // p, div, section, li outside a list, dd...: a paragraph break around the content.
          this.flush();
          this.children(node.children, style, depth + 1);
          this.flush();
        } else {
          // span, u, mark, sup, sub, small, font, time, unknown tags: keep the text.
          this.children(node.children, style, depth + 1);
        }
    }
  }

  private heading(
    node: ElementNode,
    level: 1 | 2 | 3 | 4 | 5 | 6,
    depth: number,
  ) {
    const holder: ContentBlock[] = [];
    const child = new Converter(holder);
    child.children(node.children, {}, depth + 1);
    child.flush();
    const spans: InlineSpan[] = [];
    for (const block of holder) {
      if (block.type === 'paragraph') {
        if (spans.length) {
          appendSpan(spans, ' ', {});
        }
        spans.push(...block.spans);
      }
    }
    if (spansText(spans).trim()) {
      this.blocks.push({ type: 'heading', level, spans });
    }
    // Images inside headings are rare; they are dropped with the heading's markup.
  }

  private list(node: ElementNode, depth: number) {
    this.flush();
    const items: ContentBlock[][] = [];
    for (const child of node.children) {
      if (isElement(child) && child.tag === 'li') {
        const inner: ContentBlock[] = [];
        const converter = new Converter(inner);
        converter.children(child.children, {}, depth + 1);
        converter.flush();
        if (inner.length) {
          items.push(inner);
        }
      }
    }
    if (items.length) {
      this.blocks.push({
        type: 'list',
        ordered: node.tag === 'ol',
        start: dimension(node.attrs.start) ?? 1,
        items,
      });
    }
  }

  private image(node: ElementNode, caption: string) {
    const url = imageSource(node.attrs);
    if (!url) {
      return;
    }
    this.push({
      type: 'image',
      url,
      alt: node.attrs.alt?.trim() ?? '',
      width: dimension(node.attrs.width),
      height: dimension(node.attrs.height),
      caption,
    });
  }

  private figure(node: ElementNode, depth: number) {
    this.flush();
    const captionNode = node.children
      .filter(isElement)
      .find(child => child.tag === 'figcaption');
    const caption = captionNode
      ? normalizeSpans([{ text: elementText(captionNode) }])
          .map(s => s.text)
          .join('')
      : '';
    let usedCaption = false;
    const walk = (nodes: HtmlNode[], level: number) => {
      for (const child of nodes) {
        if (!isElement(child) || child === captionNode || level > MAX_DEPTH) {
          continue;
        }
        if (child.tag === 'img') {
          this.image(child, usedCaption ? '' : caption);
          usedCaption = true;
        } else if (child.tag === 'iframe' || child.tag === 'video') {
          this.node(child, {}, depth + 1);
        } else {
          walk(child.children, level + 1);
        }
      }
    };
    walk(node.children, 0);
    if (caption && !usedCaption) {
      this.push({
        type: 'paragraph',
        spans: [{ text: caption, italic: true }],
      });
    }
  }

  private table(node: ElementNode) {
    this.flush();
    const rows: ElementNode[] = [];
    const collect = (nodes: HtmlNode[]) => {
      for (const child of nodes) {
        if (!isElement(child)) {
          continue;
        }
        if (child.tag === 'tr') {
          rows.push(child);
        } else {
          collect(child.children);
        }
      }
    };
    collect(node.children);
    for (const row of rows) {
      const cells = row.children
        .filter(isElement)
        .filter(cell => cell.tag === 'td' || cell.tag === 'th')
        .map(cell =>
          normalizeSpans([{ text: elementText(cell) }])
            .map(s => s.text)
            .join(''),
        )
        .filter(Boolean);
      if (cells.length) {
        this.blocks.push({
          type: 'paragraph',
          spans: [
            {
              text: cells.join(' | '),
              bold:
                row.children.some(c => isElement(c) && c.tag === 'th') ||
                undefined,
            },
          ],
        });
      }
    }
  }
}

/**
 * Converts WordPress `content.rendered` HTML to renderable blocks: paragraphs,
 * headings, lists, quotes, images (with captions), code, rules and embeds, with
 * bold/italic/code/link formatting. Scripts, styles and forms are dropped; link
 * targets are limited to http(s), mailto and tel. The wording is never changed.
 */
export function parseArticleHtml(html: string): ContentBlock[] {
  const root = parseHtml(html);
  const blocks: ContentBlock[] = [];
  const converter = new Converter(blocks);
  converter.children(root.children, {}, 0);
  converter.flush();
  return blocks;
}
