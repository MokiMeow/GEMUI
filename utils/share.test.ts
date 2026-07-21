import { describe, expect, it } from 'vitest';
import { decodeShareData, encodeShareData } from './share';

describe('share data', () => {
  it('round-trips and minifies a shared design', () => {
    const encoded = encodeShareData({
      prompt: 'A compact dashboard',
      styleName: 'Signal Grid',
      html: '<main>\n  <!-- remove -->\n  <h1>Hello</h1>\n</main>',
    });

    expect(decodeShareData(encoded)).toEqual({
      prompt: 'A compact dashboard',
      styleName: 'Signal Grid',
      html: '<main><h1>Hello</h1></main>',
      version: 1,
    });
  });

  it('rejects malformed or incomplete payloads', () => {
    expect(decodeShareData('not-valid-compressed-data')).toBeNull();
    expect(decodeShareData(encodeShareData({ prompt: '', styleName: '', html: '<p>x</p>' }))).toBeNull();
  });
});
