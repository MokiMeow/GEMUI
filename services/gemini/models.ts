export type TextModelId = 'gemini-3.6-flash';
export type ImageModelId = 'gemini-3.1-flash-image' | 'gemini-3-pro-image';
export type ImageSize = '1K' | '2K' | '4K';

export const TEXT_MODEL = Object.freeze({
  id: 'gemini-3.6-flash' as const,
  label: 'Gemini 3.6 Flash',
  stability: 'stable' as const,
  use: 'ui-generation' as const,
});

export const IMAGE_MODELS = Object.freeze([
  Object.freeze({
    id: 'gemini-3.1-flash-image' as const,
    label: 'Gemini 3.1 Flash Image',
    stability: 'stable' as const,
    sizes: Object.freeze(['1K', '2K', '4K'] as const),
    maxReferences: 14,
    use: 'fast-image-generation' as const,
    pricesUsd: Object.freeze({ '1K': 0.067, '2K': 0.101, '4K': 0.151 }),
  }),
  Object.freeze({
    id: 'gemini-3-pro-image' as const,
    label: 'Gemini 3 Pro Image',
    stability: 'stable' as const,
    sizes: Object.freeze(['1K', '2K', '4K'] as const),
    maxReferences: 14,
    use: 'quality-image-generation' as const,
    pricesUsd: Object.freeze({ '1K': 0.134, '2K': 0.134, '4K': 0.24 }),
  }),
]);

export type ImageModel = (typeof IMAGE_MODELS)[number];

export const getImageModel = (id: string): ImageModel => {
  const model = IMAGE_MODELS.find((candidate) => candidate.id === id);
  if (!model) throw new Error(`Unsupported image model: ${id}`);
  return model;
};
