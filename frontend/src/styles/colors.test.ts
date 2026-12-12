// Every color comes from a token in tokens.css, which has a value for each mode. A color written
// anywhere else (including inside a data URL, as %23 plus hex) stays the same in dark mode.
const styles = import.meta.glob<string>('./*.css', { query: '?raw', import: 'default', eager: true });
const literalColor = /(#|%23)[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;

test.each(Object.entries(styles).filter(([path]) => path !== './tokens.css'))(
  '%s uses tokens for every color',
  (_path, css) => {
    const offending = css.split('\n').filter((line) => literalColor.test(line));
    expect(offending).toEqual([]);
  },
);

test('the check catches a color written in a data URL', () => {
  expect(literalColor.test('url("data:image/svg+xml,%3Csvg stroke=\'%234F6874\'")')).toBe(true);
});
