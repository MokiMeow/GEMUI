import { compressToEncodedURIComponent } from 'lz-string';
import { afterEach, describe, expect, it } from 'vitest';
import { decodeShareData, encodeShareData, generateShareUrl, parseSharedDesignFromUrl } from './share';

afterEach(() => window.history.replaceState({}, '', '/'));

describe('share data', () => {
  it('round-trips exact whitespace and comments in version 2', () => {
    const html = '<main>\n  <!-- keep -->\n  <h1>Hello</h1>\n</main>';
    const encoded = encodeShareData({ prompt: 'A dashboard', styleName: 'Signal', html });

    expect(decodeShareData(encoded)).toEqual({ prompt: 'A dashboard', styleName: 'Signal', html, version: 2 });
    expect(generateShareUrl(html, 'Signal', 'A dashboard')).toContain('#share=v2.');
  });

  it('rejects malformed, incomplete, and oversized payloads before sharing', () => {
    expect(decodeShareData('not-valid')).toBeNull();
    expect(decodeShareData(encodeShareData({ prompt: '', styleName: '', html: '<p>x</p>' }))).toBeNull();
    expect(() => generateShareUrl('x'.repeat(2_000_000), 'Style', 'Prompt')).toThrow(/too large/i);
  });

  it('decodes legacy version-1 query links', () => {
    const legacy = compressToEncodedURIComponent(JSON.stringify({ p: 'Legacy', h: '<main>Old</main>', s: 'Old', v: 1 }));
    window.history.replaceState({}, '', `/?share=${legacy}`);

    expect(parseSharedDesignFromUrl()).toMatchObject({
      prompt: 'Legacy', html: '<main>Old</main>', styleName: 'Old', version: 1,
    });
  });
});
