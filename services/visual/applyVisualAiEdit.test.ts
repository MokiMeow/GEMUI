import { describe, expect, it } from 'vitest';
import { ensureStableIdsAndUserStyle } from '../../flashHtml';
import type { VisualEditOperation } from '../gemini/schemas';
import { applyVisualAiEdit } from './applyVisualAiEdit';

describe('applyVisualAiEdit', () => {
  it('applies valid selected-element operations and reports exactly what changed', () => {
    const html = ensureStableIdsAndUserStyle('<main><h1 data-flashui-id="title">A loud title</h1></main>');
    const ops: VisualEditOperation[] = [
      { type: 'setStyle', id: 'title', style: { 'font-size': '40px', margin: '0 0 12px' } },
      { type: 'setText', id: 'another-node', text: 'Wrong target' },
    ];

    const result = applyVisualAiEdit({ html, selectedId: 'title', ops });

    expect(result.changed).toBe(true);
    expect(result.appliedCount).toBe(1);
    expect(result.ignoredCount).toBe(1);
    expect(result.summary).toBe('Changed font size and margin.');
    expect(result.html).toContain('font-size: 40px !important');
    expect(result.html).toContain('margin: 0 0 12px !important');
    expect(result.html).not.toContain('Wrong target');
  });

  it('returns a useful explanation instead of silently accepting unusable operations', () => {
    const html = ensureStableIdsAndUserStyle('<p data-flashui-id="copy">Original copy</p>');
    const result = applyVisualAiEdit({
      html,
      selectedId: 'copy',
      ops: [{ type: 'setText', id: 'wrong-node', text: 'Updated copy' }],
    });

    expect(result.changed).toBe(false);
    expect(result.appliedCount).toBe(0);
    expect(result.ignoredCount).toBe(1);
    expect(result.summary).toMatch(/did not return a usable change for the selected element/i);
    expect(result.html).toBe(html);
  });

  it('reports only operations that actually changed the artifact', () => {
    const html = ensureStableIdsAndUserStyle('<h2 data-flashui-id="heading">Same heading</h2>');
    const result = applyVisualAiEdit({
      html,
      selectedId: 'heading',
      ops: [
        { type: 'setText', id: 'heading', text: 'Same heading' },
        { type: 'setStyle', id: 'heading', style: { 'font-size': '32px' } },
      ],
    });

    expect(result.changed).toBe(true);
    expect(result.appliedCount).toBe(1);
    expect(result.ignoredCount).toBe(1);
    expect(result.summary).toBe('Changed font size.');
  });
});
