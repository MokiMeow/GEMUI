import { describe, expect, it } from 'vitest';
import {
  parseDesignDirections,
  parseVisualEdit,
  type DesignDirection,
} from './schemas';

const directions: DesignDirection[] = [
  {
    name: 'Field Notes',
    rationale: 'Organizes trail observations around the walker’s next decision.',
    signature: 'A route ribbon that doubles as progress and navigation.',
    colors: [
      { name: 'Pine', value: '#173F35' },
      { name: 'Fog', value: '#EDF2EC' },
      { name: 'Clay', value: '#B35C3D' },
      { name: 'Ink', value: '#17201C' },
    ],
    typography: { display: 'Fraunces', body: 'Source Sans 3' },
    layout: 'A route-led single column with contextual side notes.',
    motion: 'The route marker advances only after a completed step.',
  },
  {
    name: 'Trail Desk',
    rationale: 'Prioritizes comparison and quick planning for repeat walkers.',
    signature: 'A persistent conditions rail with direct route filtering.',
    colors: [
      { name: 'Basalt', value: '#202422' },
      { name: 'Lichen', value: '#A8B56A' },
      { name: 'Snow', value: '#F7F8F3' },
      { name: 'Lake', value: '#2D6F80' },
    ],
    typography: { display: 'Manrope', body: 'Noto Sans' },
    layout: 'A compact two-pane planning workspace.',
    motion: 'Filters update without decorative movement.',
  },
  {
    name: 'Summit Story',
    rationale: 'Makes one chosen route feel understandable before departure.',
    signature: 'Elevation becomes the page’s narrative spine.',
    colors: [
      { name: 'Sky', value: '#B9D8E7' },
      { name: 'Stone', value: '#5D625F' },
      { name: 'Sun', value: '#F2B84B' },
      { name: 'Paper', value: '#FCFBF5' },
    ],
    typography: { display: 'Newsreader', body: 'Public Sans' },
    layout: 'An elevation-led narrative with anchored practical details.',
    motion: 'A single reduced-motion-safe elevation reveal.',
  },
];

describe('Gemini structured response parsers', () => {
  it('accepts exactly three complete and distinct design directions', () => {
    expect(parseDesignDirections(directions)).toEqual(directions);
  });

  it('rejects an incomplete direction set', () => {
    expect(() => parseDesignDirections(directions.slice(0, 2))).toThrow(
      'exactly three design directions',
    );
  });

  it('rejects directions without a usable token palette', () => {
    const invalid = structuredClone(directions);
    invalid[0].colors = [{ name: 'Ink', value: '#000000' }];
    expect(() => parseDesignDirections(invalid)).toThrow('four to six colors');
  });

  it('accepts bounded visual operations and rejects executable operations', () => {
    expect(
      parseVisualEdit({
        ops: [{ type: 'setStyle', id: 'hero', style: { color: '#ffffff' } }],
      }),
    ).toEqual({
      ops: [{ type: 'setStyle', id: 'hero', style: { color: '#ffffff' } }],
    });

    expect(() =>
      parseVisualEdit({ ops: [{ type: 'runScript', id: 'hero', code: 'alert(1)' }] }),
    ).toThrow('visual edit operation');
  });

  it('normalizes safe visual edit envelopes used by different providers', () => {
    const operation = { type: 'setText', id: 'hero', text: 'Updated heading' };

    expect(parseVisualEdit([operation])).toEqual({ ops: [operation] });
    expect(parseVisualEdit({ operations: [operation] })).toEqual({ ops: [operation] });
    expect(parseVisualEdit({ result: { ops: [operation] } })).toEqual({ ops: [operation] });
    expect(parseVisualEdit(operation)).toEqual({ ops: [operation] });
  });

  it('explains when structured JSON has no usable selected-element operation', () => {
    expect(() => parseVisualEdit({ message: 'I changed the design' })).toThrow(
      /without usable edit operations/i,
    );
  });

  it('normalizes safe camel-case style keys that models copy from computed styles', () => {
    expect(parseVisualEdit({
      ops: [{
        type: 'setStyle',
        id: 'hero',
        style: { fontSize: '40px', backgroundColor: '#111111', borderRadius: '12px' },
      }],
    })).toEqual({
      ops: [{
        type: 'setStyle',
        id: 'hero',
        style: { 'font-size': '40px', 'background-color': '#111111', 'border-radius': '12px' },
      }],
    });
  });
});

