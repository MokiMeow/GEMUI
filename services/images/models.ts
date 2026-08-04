import { IMAGE_MODELS as GEMINI_IMAGE_MODELS, type ImageModelId as GeminiImageModelId } from '../gemini/models';

export type ImageProviderId = 'google' | 'openai';
export type ImageGenerationModelId = GeminiImageModelId | 'gpt-image-2';
export type OpenAIImageSize = '1024x1024' | '1024x1536' | '1536x1024' | '2560x1440';
export type OpenAIImageQuality = 'low' | 'medium' | 'high';

export interface ImageGenerationModel {
    id: ImageGenerationModelId;
    provider: ImageProviderId;
    providerLabel: string;
    label: string;
    description: string;
}

const GEMINI_MODELS: ImageGenerationModel[] = GEMINI_IMAGE_MODELS.map((model) => ({
    id: model.id,
    provider: 'google',
    providerLabel: 'Google',
    label: model.label,
    description: model.use === 'fast-image-generation'
        ? 'Fast concept images and iteration.'
        : 'Higher-fidelity renders and typography.',
}));

export const IMAGE_GENERATION_MODELS: readonly ImageGenerationModel[] = Object.freeze([
    ...GEMINI_MODELS,
    Object.freeze({
        id: 'gpt-image-2' as const,
        provider: 'openai' as const,
        providerLabel: 'OpenAI',
        label: 'GPT Image 2',
        description: 'OpenAI\'s current image model for precise generation and editing.',
    }),
]);

export const OPENAI_IMAGE_SIZES: readonly OpenAIImageSize[] = Object.freeze([
    '1024x1024',
    '1024x1536',
    '1536x1024',
    '2560x1440',
]);

export const OPENAI_IMAGE_QUALITIES: readonly OpenAIImageQuality[] = Object.freeze(['low', 'medium', 'high']);

const OPENAI_OUTPUT_PRICES_USD: Record<OpenAIImageSize, Record<OpenAIImageQuality, number | null>> = {
    '1024x1024': { low: 0.006, medium: 0.053, high: 0.211 },
    '1024x1536': { low: 0.005, medium: 0.041, high: 0.165 },
    '1536x1024': { low: 0.005, medium: 0.041, high: 0.165 },
    '2560x1440': { low: null, medium: null, high: null },
};

export const getImageGenerationModel = (id: ImageGenerationModelId): ImageGenerationModel => {
    const model = IMAGE_GENERATION_MODELS.find((candidate) => candidate.id === id);
    if (!model) throw new Error(`Unsupported image model: ${id}`);
    return model;
};

export const openAIImageOutputPrice = (size: OpenAIImageSize, quality: OpenAIImageQuality): number | null => (
    OPENAI_OUTPUT_PRICES_USD[size][quality]
);

export const openAIImageSizeLabel = (size: OpenAIImageSize): string => {
    if (size === '1024x1024') return 'Square · 1024 × 1024';
    if (size === '1024x1536') return 'Portrait · 1024 × 1536';
    if (size === '1536x1024') return 'Landscape · 1536 × 1024';
    return 'Widescreen · 2560 × 1440';
};
