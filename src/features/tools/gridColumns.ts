/**
 * The narrowest a grid card may be at normal text size. It gives three columns
 * from a 320-wide screen (288 of content) upwards.
 */
const MIN_CARD_WIDTH = 90;
const MAX_COLUMNS = 6;

/**
 * How many grid cards fit in a row. Larger system text needs wider cards, so the
 * count drops instead of the labels being squeezed.
 */
export function gridColumns(
  contentWidth: number,
  fontScale: number,
  gap: number,
): number {
  const minWidth = MIN_CARD_WIDTH * Math.max(1, fontScale);
  const fits = Math.floor((contentWidth + gap) / (minWidth + gap));
  return Math.min(MAX_COLUMNS, Math.max(1, fits));
}
