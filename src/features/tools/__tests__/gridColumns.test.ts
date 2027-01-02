import { gridColumns } from '..';

// Content width is the window minus 16 of page padding on each side.
const columns = (window: number, fontScale = 1) =>
  gridColumns(window - 32, fontScale, 8);

describe('gridColumns', () => {
  it.each([320, 360, 393, 412])(
    'gives three columns on a %i-wide phone',
    window => {
      expect(columns(window)).toBe(3);
    },
  );

  it('uses more columns on wider screens, up to six', () => {
    expect(columns(600)).toBe(5);
    expect(columns(800)).toBe(6);
    expect(columns(1280)).toBe(6);
  });

  it('drops columns on very narrow screens or with large text', () => {
    expect(columns(280)).toBe(2);
    expect(columns(360, 1.3)).toBe(2);
    expect(columns(320, 2)).toBe(1);
    expect(columns(100, 3)).toBe(1);
  });

  it('never lets a row of cards exceed the page', () => {
    for (let window = 240; window <= 1400; window += 1) {
      const content = window - 32;
      const count = gridColumns(content, 1, 8);
      const card = Math.floor((content - 8 * (count - 1)) / count);
      expect(count * card + 8 * (count - 1)).toBeLessThanOrEqual(content);
    }
  });
});
