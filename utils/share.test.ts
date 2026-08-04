import { compressToEncodedURIComponent } from 'lz-string';
import { afterEach, describe, expect, it } from 'vitest';
import { decodeShareData, encodeShareData, generateShareUrl, parseSharedDesignFromUrl } from './share';

afterEach(() => window.history.replaceState({}, '', '/'));

describe('share data', () => {
  it('round-trips exact whitespace and comments in a clean version 3 link', () => {
    const html = '<main>\n  <!-- keep -->\n  <h1>Hello</h1>\n</main>';
    const encoded = encodeShareData({ prompt: 'A dashboard', styleName: 'Signal', html });

    expect(decodeShareData(encoded)).toEqual({ prompt: 'A dashboard', styleName: 'Signal', html, version: 3, mode: 'clean', includePrompt: true });
    expect(generateShareUrl(html, 'Signal', 'A dashboard')).toContain('#share=v3.');
  });

  it('can omit the private prompt and still open as a clean presentation', () => {
    const url = generateShareUrl('<main>Shared</main>', 'Signal', 'Private prompt', { mode: 'clean', includePrompt: false });
    window.history.replaceState({}, '', url);
    expect(parseSharedDesignFromUrl()).toMatchObject({ prompt: '', mode: 'clean', includePrompt: false });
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
