import { describe, expect, it } from 'vitest';
import {
  isValidIframeOrigin,
  isValidIframeMessageSource,
  sanitizeExportTreePayload,
  sanitizeSelectionPayload,
  validateIncomingMessage,
  validateOutgoingMessage,
} from './iframeSecurity';

describe('iframe message validation', () => {
  it('accepts known messages with an artifact identifier', () => {
    expect(validateOutgoingMessage({ type: 'flashui:set-xray', artifactId: 'artifact-1' })).toBe(true);
    expect(validateIncomingMessage({ type: 'flashui:ready', artifactId: 'artifact-1' })).toBe(true);
  });

  it('rejects unknown or incomplete messages', () => {
    expect(validateOutgoingMessage({ type: 'other', artifactId: 'artifact-1' })).toBe(false);
    expect(validateIncomingMessage({ type: 'flashui:ready' })).toBe(false);
  });

  it('only accepts the opaque origin used by sandboxed srcdoc frames', () => {
    expect(isValidIframeOrigin('null')).toBe(true);
    expect(isValidIframeOrigin('https://example.com')).toBe(false);
  });

  it('binds messages to the iframe that owns the claimed artifact ID', () => {
    const artifactOne = {} as Window;
    const artifactTwo = {} as Window;
    const frames = [
      { title: 'artifact-1', contentWindow: artifactOne },
      { title: 'artifact-2', contentWindow: artifactTwo },
    ];

    expect(isValidIframeMessageSource(artifactOne, 'artifact-1', frames)).toBe(true);
    expect(isValidIframeMessageSource(artifactOne, 'artifact-2', frames)).toBe(false);
    expect(isValidIframeMessageSource(null, 'artifact-1', frames)).toBe(false);
  });
});

describe('iframe payload limits', () => {
  it('normalizes selection fields and limits large text values', () => {
    const sanitized = sanitizeSelectionPayload({
      artifactId: 'artifact-1',
      tagName: 'x'.repeat(100),
      outerHTML: 'h'.repeat(60_000),
      textContent: 't'.repeat(12_000),
      box: { x: '12', y: null, width: 40, height: Number.NaN },
    });

    expect(sanitized.tagName).toHaveLength(50);
    expect(sanitized.outerHTML).toHaveLength(50_000);
    expect(sanitized.textContent).toHaveLength(10_000);
    expect(sanitized.box).toEqual({ x: 12, y: 0, width: 40, height: 0 });
  });

  it('limits exported trees to one thousand nodes', () => {
    const nodes = Array.from({ length: 1_100 }, (_, id) => ({ id: String(id), tagName: 'div' }));
    expect(sanitizeExportTreePayload({ nodes })).toHaveLength(1_000);
  });

  it('bounds and validates every exported node field', () => {
    const [node] = sanitizeExportTreePayload({
      nodes: [
        {
          id: 'i'.repeat(500),
          parentId: 42,
          tagName: 'SCRIPT<script>',
          text: 't'.repeat(20_000),
          children: ['child', 10, 'x'.repeat(500)],
          computed: {
            color: 'c'.repeat(500),
            backgroundImage: 'url(javascript:bad)',
            unknown: 'drop-me',
          },
          box: { x: Infinity, y: -10, width: 1e20, height: '50' },
        },
        null,
      ],
    });

    expect(node.id).toHaveLength(200);
    expect(node.parentId).toBeNull();
    expect(node.tagName).toBe('scriptscript');
    expect(node.text).toHaveLength(10_000);
    expect(node.children).toEqual(['child', 'x'.repeat(200)]);
    expect(node.computed).toEqual({ color: 'c'.repeat(200) });
    expect(node.box).toEqual({ x: 0, y: -10, width: 1_000_000, height: 50 });
    expect(sanitizeExportTreePayload({ nodes: [null] })).toEqual([]);
  });
});
