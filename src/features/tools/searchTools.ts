import { resources } from '../../i18n';
import {
  TOOL_CATEGORIES,
  TOOLS,
  type Tool,
  type ToolCategory,
} from './catalogue';

export interface ToolSection {
  category: ToolCategory;
  tools: readonly Tool[];
}

/** One form for comparison: composed characters, lower case, no joiners. */
function normalize(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[\u200B-\u200D]/g, '')
    .toLowerCase();
}

/** English and Nepali are both searched, whatever the app language is. */
const SEARCH_TEXT = new Map(
  TOOLS.map(tool => [
    tool.id,
    normalize(
      [
        resources.en[tool.nameKey],
        resources.np[tool.nameKey],
        resources.en[tool.descriptionKey],
        resources.np[tool.descriptionKey],
        ...tool.keywords.en,
        ...tool.keywords.np,
      ].join('\n'),
    ),
  ]),
);

/**
 * The catalogue grouped by category, in catalogue order. Every word of the
 * query must appear in a tool's text. Categories without a match are left out;
 * an empty query returns everything.
 */
export function searchTools(query: string): ToolSection[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return TOOL_CATEGORIES.map(category => ({
    category,
    tools: TOOLS.filter(
      tool =>
        tool.categoryId === category.id &&
        words.every(word => SEARCH_TEXT.get(tool.id)!.includes(word)),
    ),
  })).filter(section => section.tools.length > 0);
}
