import React from 'react';
import { getImageModel, IMAGE_MODELS } from '../services/gemini/models';
import type { ImageModelId, ImageSize } from '../services/gemini/models';

export type ImageGenModel = ImageModelId;
export type ImageGenAspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9' | '21:9';
export type ImageGenResolution = ImageSize;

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
    isLoading: boolean;
    error: string | null;
    images: GeneratedImage[];
    onPromptChange: (value: string) => void;
    onModelChange: (value: ImageGenModel) => void;
    onAspectRatioChange: (value: ImageGenAspectRatio) => void;
    onResolutionChange: (value: ImageGenResolution) => void;
    onGenerate: () => void;
    onUseAsReference: (img: GeneratedImage) => void;
    onDownload: (img: GeneratedImage) => void;
    onClear: () => void;
    onDismissError: () => void;
}

const ASPECT_RATIOS: ImageGenAspectRatio[] = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
export const ImageGeneratorPanel: React.FC<ImageGeneratorPanelProps> = ({
    prompt,
    model,
    aspectRatio,
    resolution,
    isLoading,
    error,
    images,
    onPromptChange,
    onModelChange,
    onAspectRatioChange,
    onResolutionChange,
    onGenerate,
    onUseAsReference,
    onDownload,
    onClear,
    onDismissError,
}) => {
    const modelConfig = getImageModel(model);

    return (
        <div className="image-gen">
            <div className="image-gen-form">
                <label className="image-gen-label" htmlFor="image-generation-prompt">Prompt</label>
                <textarea
                    id="image-generation-prompt"
                    className="image-gen-textarea"
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    placeholder="Describe the image you want to generate..."
                    rows={5}
                    disabled={isLoading}
                />

                <div className="image-gen-row">
                    <div className="image-gen-field image-gen-model-field">
                        <span className="image-gen-label">Model</span>
                        <div className="image-gen-model-options" role="radiogroup" aria-label="Image generation model">
                            {IMAGE_MODELS.map((option) => (
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={model === option.id}
                                    className={model === option.id ? 'selected' : ''}
                                    key={option.id}
                                    onClick={() => onModelChange(option.id)}
                                    disabled={isLoading}
                                >
                                    <strong>{option.label.replace('Gemini ', '')}</strong>
                                    <small>
                                        {option.use === 'fast-image-generation' ? 'Fast' : 'Highest fidelity'} · ${option.pricesUsd[resolution]} at {resolution}
                                    </small>
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="image-gen-field">
                        <label className="image-gen-label" htmlFor="image-generation-aspect">Aspect</label>
                        <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                            <select
                                id="image-generation-aspect"
                                className="image-gen-select"
                                value={aspectRatio}
                                onChange={(e) => onAspectRatioChange(e.target.value as ImageGenAspectRatio)}
                                disabled={isLoading}
                            >
                                {ASPECT_RATIOS.map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="image-gen-field">
                        <label className="image-gen-label" htmlFor="image-generation-size">Size</label>
                        <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                            <select
                                id="image-generation-size"
                                className="image-gen-select"
                                value={resolution}
                                onChange={(e) => onResolutionChange(e.target.value as ImageGenResolution)}
                                disabled={isLoading}
                            >
                                {modelConfig.sizes.map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="image-gen-error" role="alert">
                        <div className="image-gen-error-row">
                            <div className="image-gen-error-title">Image generation failed</div>
                            <button className="image-gen-error-close" onClick={onDismissError} aria-label="Dismiss error">
                                ×
                            </button>
                        </div>
                        <div className="image-gen-error-msg">{error}</div>
                    </div>
                )}

                <div className="image-gen-actions">
                    <button className="image-gen-btn primary" onClick={onGenerate} disabled={isLoading || !prompt.trim()}>
                        {isLoading ? 'Generating...' : 'Generate image'}
                    </button>
                    <button className="image-gen-btn" onClick={onClear} disabled={isLoading || images.length === 0}>
                        Clear
                    </button>
                </div>
            </div>

            {images.length > 0 && (
                <div className="image-gen-grid">
                    {images.slice().reverse().map((img) => (
                        <div key={img.id} className="image-gen-card">
                            <div className="image-gen-thumb">
                                <img src={img.dataUrl} alt={img.prompt} />
                            </div>
                            <div className="image-gen-meta">
                                <div className="image-gen-prompt" title={img.prompt}>{img.prompt}</div>
                                <div className="image-gen-sub">{img.model} · {img.mimeType}</div>
                            </div>
                            <div className="image-gen-card-actions">
                                <button className="drawer-btn small" onClick={() => onUseAsReference(img)} disabled={isLoading}>
                                    Use as reference
                                </button>
                                <button className="drawer-btn small secondary" onClick={() => onDownload(img)} disabled={isLoading}>
                                    Download
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ImageGeneratorPanel;
