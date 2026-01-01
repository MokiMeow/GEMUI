import React from 'react';

export type ImageGenModel = 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview';
export type ImageGenAspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9' | '21:9';
export type ImageGenResolution = '1K' | '2K' | '4K';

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
const RESOLUTIONS: ImageGenResolution[] = ['1K', '2K', '4K'];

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
    const supportsResolution = model === 'gemini-3-pro-image-preview';

    return (
        <div className="image-gen">
            <div className="image-gen-form">
                <label className="image-gen-label">Prompt</label>
                <textarea
                    className="image-gen-textarea"
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    placeholder="Describe the image you want to generate…"
                    rows={5}
                    disabled={isLoading}
                />

                <div className="image-gen-row">
                    <div className="image-gen-field">
                        <label className="image-gen-label">Model</label>
                        <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                            <select
                                className="image-gen-select"
                                value={model}
                                onChange={(e) => onModelChange(e.target.value as ImageGenModel)}
                                disabled={isLoading}
                            >
                                <option value="gemini-2.5-flash-image">Gemini 2.5 Flash Image</option>
                                <option value="gemini-3-pro-image-preview">Gemini 3 Pro Image Preview</option>
                            </select>
                        </div>
                    </div>
                    <div className="image-gen-field">
                        <label className="image-gen-label">Aspect</label>
                        <div className="image-gen-select-wrap" data-disabled={isLoading ? 'true' : 'false'}>
                            <select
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
                        <label className="image-gen-label">Size</label>
                        <div className="image-gen-select-wrap" data-disabled={(isLoading || !supportsResolution) ? 'true' : 'false'}>
                            <select
                                className="image-gen-select"
                                value={resolution}
                                onChange={(e) => onResolutionChange(e.target.value as ImageGenResolution)}
                                disabled={isLoading || !supportsResolution}
                                title={supportsResolution ? undefined : 'Only supported on Gemini 3 Pro Image Preview'}
                            >
                                {RESOLUTIONS.map((r) => (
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
                        {isLoading ? 'Generating…' : 'Generate Image'}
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
