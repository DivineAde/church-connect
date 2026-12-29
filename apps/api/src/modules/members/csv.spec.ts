import { parseCsv, toCsv } from './csv';

describe('csv', () => {
  it('neutralises spreadsheet formulas but keeps phone numbers', () => {
    expect(toCsv([['=HYPERLINK("x")', '+234 800 000']])).toBe(
      `"'=HYPERLINK(""x"")","+234 800 000"`,
    );
  });
  it('reads quoted commas, quotes and line breaks', () => {
    expect(parseCsv('a,b\r\n"x, y","he said ""hi""\nbye"\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'he said "hi"\nbye'],
    ]);
  });
});
