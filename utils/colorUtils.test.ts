import { describe, expect, it } from 'vitest';
import { cssColorToHex } from './colorUtils';

describe('cssColorToHex', () => {
  it('expands shorthand hexadecimal colors', () => {
    expect(cssColorToHex('#0af')).toBe('#00aaff');
  });

  it('converts and clamps RGB channel values', () => {
    expect(cssColorToHex('rgb(300, 12.4, 0)')).toBe('#ff0c00');
  });

  it('returns an empty value for unsupported colors', () => {
    expect(cssColorToHex('rebeccapurple')).toBe('');
  });
});
