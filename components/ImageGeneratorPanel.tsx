import React from 'react';
import { getImageModel as getGeminiImageModel } from '../services/gemini/models';
import type { ImageSize } from '../services/gemini/models';
import {
    getImageGenerationModel,
    IMAGE_GENERATION_MODELS,
    OPENAI_IMAGE_QUALITIES,
    OPENAI_IMAGE_SIZES,
    openAIImageOutputPrice,
    openAIImageSizeLabel,
    type ImageGenerationModelId,
    type OpenAIImageQuality,
    type OpenAIImageSize,
} from '../services/images/models';

export type ImageGenModel = ImageGenerationModelId;
export type ImageGenAspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9' | '21:9';
export type ImageGenResolution = ImageSize;
export type { OpenAIImageQuality, OpenAIImageSize };

export interface GeneratedImage {
    id: string;
    dataUrl: string;
    base64: string;
    mimeType: string;
    prompt: string;
    model: ImageGenModel;
    createdAt: number;
}

interface ImageGeneratorPanelProps {
    prompt: string;
    model: ImageGenModel;
    aspectRatio: ImageGenAspectRatio;
    resolution: ImageGenResolution;
    openAIImageSize: OpenAIImageSize;
    openAIImageQuality: OpenAIImageQuality;
    isLoading: boolean;
    error: string | null;
    images: GeneratedImage[];
    onPromptChange: (value: string) => void;
    onModelChange: (value: ImageGenModel) => void;
    onAspectRatioChange: (value: ImageGenAspectRatio) => void;
    onResolutionChange: (value: ImageGenResolution) => void;
    onOpenAIImageSizeChange: (value: OpenAIImageSize) => void;
    onOpenAIImageQualityChange: (value: OpenAIImageQuality) => void;
    onGenerate: () => void;
    onUseAsReference: (img: GeneratedImage) => void;
    onDownload: (img: GeneratedImage) => void;
    onClear: () => void;
    onDismissError: () => void;
}

const ASPECT_RATIOS: ImageGenAspectRatio[] = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
const qualityLabel: Record<OpenAIImageQuality, string> = { low: 'Fast', medium: 'Balanced', high: 'Best' };

export const ImageGeneratorPanel: React.FC<ImageGeneratorPanelProps> = ({
    prompt,
    model,
    aspectRatio,
    resolution,
    openAIImageSize,
    openAIImageQuality,
    isLoading,
    error,
    images,
    onPromptChange,
    onModelChange,
    onAspectRatioChange,
    onResolutionChange,
    onOpenAIImageSizeChange,
    onOpenAIImageQualityChange,
    onGenerate,
    onUseAsReference,
    onDownload,
    onClear,
    onDismissError,
}) => {
    const modelConfig = getImageGenerationModel(model);
    const isOpenAI = modelConfig.provider === 'openai';
    const geminiConfig = isOpenAI ? null : getGeminiImageModel(model);
    const openAIPrice = isOpenAI ? openAIImageOutputPrice(openAIImageSize, openAIImageQuality) : null;

    return (
        <div className="image-gen">
            <div className="image-gen-intro">
                <p>Generate a visual, then attach it to your next interface prompt.</p>
                <span>Requests go directly to the selected provider.</span>
            </div>

            <div className="image-gen-form">
                <div className="image-gen-field">
                    <label className="image-gen-label" htmlFor="image-generation-prompt">Describe the image</label>
                    <textarea
                        id="image-generation-prompt"
                        className="image-gen-textarea"
                        value={prompt}
                        onChange={(event) => onPromptChange(event.target.value)}
                        placeholder="A quiet editorial workspace photographed in soft morning light..."
                        rows={5}
                        disabled={isLoading}
                    />
                </div>

                <fieldset className="image-gen-field image-gen-model-field">
                    <legend className="image-gen-label">Choose a model</legend>
                    <div className="image-gen-model-options" role="radiogroup" aria-label="Image generation model">
                        {IMAGE_GENERATION_MODELS.map((option) => {
                            const selected = model === option.id;
                            const geminiOption = option.provider === 'google' ? getGeminiImageModel(option.id) : null;
                            const estimate = geminiOption ? `$${geminiOption.pricesUsd[resolution]} at ${resolution}` : 'from $0.005 output';
                            return (
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    className={selected ? 'selected' : ''}
                                    key={option.id}
                                    onClick={() => onModelChange(option.id)}
                                    disabled={isLoading}
                                >
                                    <span className="image-gen-model-heading">
                                        <strong>{option.label}</strong>
                                        <span>{option.providerLabel}</span>
                                    </span>
                                    <small>{option.description}</small>
                                    <em>{estimate}</em>
                                </button>
                            );
                        })}
                    </div>
                </fieldset>

                <div className="image-gen-settings" aria-label={`${modelConfig.label} settings`}>
                    {isOpenAI ? (
                        <>
                            <div className="image-gen-field">
                                <label className="image-gen-label" htmlFor="openai-image-size">Canvas</label>
                                <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                                    <select
                                        id="openai-image-size"
                                        className="image-gen-select"
                                        value={openAIImageSize}
                                        onChange={(event) => onOpenAIImageSizeChange(event.target.value as OpenAIImageSize)}
                                        disabled={isLoading}
                                    >
                                        {OPENAI_IMAGE_SIZES.map((size) => <option key={size} value={size}>{openAIImageSizeLabel(size)}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="image-gen-field">
                                <label className="image-gen-label" htmlFor="openai-image-quality">Quality</label>
                                <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                                    <select
                                        id="openai-image-quality"
                                        className="image-gen-select"
                                        value={openAIImageQuality}
                                        onChange={(event) => onOpenAIImageQualityChange(event.target.value as OpenAIImageQuality)}
                                        disabled={isLoading}
                                    >
                                        {OPENAI_IMAGE_QUALITIES.map((quality) => <option key={quality} value={quality}>{qualityLabel[quality]}</option>)}
                                    </select>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="image-gen-field">
                                <label className="image-gen-label" htmlFor="image-generation-aspect">Aspect</label>
                                <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                                    <select
                                        id="image-generation-aspect"
                                        className="image-gen-select"
                                        value={aspectRatio}
                                        onChange={(event) => onAspectRatioChange(event.target.value as ImageGenAspectRatio)}
                                        disabled={isLoading}
                                    >
                                        {ASPECT_RATIOS.map((ratio) => <option key={ratio} value={ratio}>{ratio}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="image-gen-field">
                                <label className="image-gen-label" htmlFor="image-generation-size">Resolution</label>
                                <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                                    <select
                                        id="image-generation-size"
                                        className="image-gen-select"
                                        value={resolution}
                                        onChange={(event) => onResolutionChange(event.target.value as ImageGenResolution)}
                                        disabled={isLoading}
                                    >
                                        {geminiConfig?.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                                    </select>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="image-gen-estimate">
                    {isOpenAI
                        ? `${openAIPrice === null ? 'Custom-size pricing varies' : `About $${openAIPrice.toFixed(3)} output`} · input tokens billed separately`
                        : `About $${geminiConfig?.pricesUsd[resolution].toFixed(3)} per image at ${resolution}`}
                </div>

                {error && (
                    <div className="image-gen-error" role="alert">
                        <div>
                            <strong>Image generation failed</strong>
                            <p>{error}</p>
                        </div>
                        <button className="image-gen-error-close" onClick={onDismissError} aria-label="Dismiss error">×</button>
                    </div>
                )}

                <div className="image-gen-actions">
                    <button className="image-gen-btn primary" onClick={onGenerate} disabled={isLoading || !prompt.trim()}>
                        {isLoading ? 'Generating image…' : `Generate with ${modelConfig.label}`}
                    </button>
                    {images.length > 0 && (
                        <button className="image-gen-btn quiet" onClick={onClear} disabled={isLoading}>Clear results</button>
                    )}
                </div>
            </div>

            {images.length > 0 && (
                <div className="image-gen-results">
                    <div className="image-gen-results-heading">
                        <strong>Recent images</strong>
                        <span>{images.length} stored in this session</span>
                    </div>
                    <div className="image-gen-grid">
                        {images.slice().reverse().map((image) => (
                            <article key={image.id} className="image-gen-card">
                                <div className="image-gen-thumb"><img src={image.dataUrl} alt={image.prompt} /></div>
                                <div className="image-gen-meta">
                                    <div className="image-gen-prompt">{image.prompt}</div>
                                    <div className="image-gen-sub">{getImageGenerationModel(image.model).label} · {image.mimeType}</div>
                                </div>
                                <div className="image-gen-card-actions">
                                    <button className="drawer-btn small" onClick={() => onUseAsReference(image)} disabled={isLoading}>Use as reference</button>
                                    <button className="drawer-btn small secondary" onClick={() => onDownload(image)} disabled={isLoading}>Download</button>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ImageGeneratorPanel;
