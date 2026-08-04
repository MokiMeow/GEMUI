import { describe, expect, it } from 'vitest';
import { IMAGE_MODELS, TEXT_MODEL, getImageModel } from './models';

describe('Gemini model registry', () => {
  it('routes UI generation through the stable production text model', () => {
    expect(TEXT_MODEL).toMatchObject({
      id: 'gemini-3.6-flash',
      stability: 'stable',
      use: 'ui-generation',
    });
  });

  it('offers only stable image models with declared capabilities', () => {
    expect(IMAGE_MODELS).toEqual([
      {
        id: 'gemini-3.1-flash-image',
        label: 'Gemini 3.1 Flash Image',
        stability: 'stable',
        sizes: ['1K', '2K', '4K'],
        maxReferences: 14,
        use: 'fast-image-generation',
        pricesUsd: { '1K': 0.067, '2K': 0.101, '4K': 0.151 },
      },
      {
        id: 'gemini-3-pro-image',
        label: 'Gemini 3 Pro Image',
        stability: 'stable',
        sizes: ['1K', '2K', '4K'],
        maxReferences: 14,
        use: 'quality-image-generation',
        pricesUsd: { '1K': 0.134, '2K': 0.134, '4K': 0.24 },
      },
    ]);
  });

  it('rejects an unknown image model rather than guessing capabilities', () => {
    expect(() => getImageModel('gemini-3-pro-image-preview')).toThrow(
      'Unsupported image model',
    );
  });
});
