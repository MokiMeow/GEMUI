import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImageGeneratorPanel } from './ImageGeneratorPanel';

const baseProps = {
    prompt: '',
    model: 'gemini-3.1-flash-image' as const,
    aspectRatio: '1:1' as const,
    resolution: '1K' as const,
    openAIImageSize: '1536x1024' as const,
    openAIImageQuality: 'medium' as const,
    isLoading: false,
    error: null,
    images: [],
    onPromptChange: vi.fn(),
    onModelChange: vi.fn(),
    onAspectRatioChange: vi.fn(),
    onResolutionChange: vi.fn(),
    onOpenAIImageSizeChange: vi.fn(),
    onOpenAIImageQualityChange: vi.fn(),
    onGenerate: vi.fn(),
    onUseAsReference: vi.fn(),
    onDownload: vi.fn(),
    onClear: vi.fn(),
    onDismissError: vi.fn(),
};

describe('ImageGeneratorPanel', () => {
    it('offers the current Gemini models and OpenAI GPT Image 2', () => {
        render(<ImageGeneratorPanel {...baseProps} />);

        expect(screen.getByRole('radio', { name: /3\.1 Flash Image/i })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('radio', { name: /3 Pro Image/i })).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('radio', { name: /GPT Image 2/i })).toHaveAttribute('aria-checked', 'false');
        expect(screen.queryByText(/preview/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/2\.5 flash image/i)).not.toBeInTheDocument();
    });

    it.each(['gemini-3.1-flash-image', 'gemini-3-pro-image'] as const)(
        'enables image size controls for %s',
        (model) => {
            render(<ImageGeneratorPanel {...baseProps} model={model} />);

            const sizeSelect = screen.getAllByRole('combobox')[1];
            expect(sizeSelect).toBeEnabled();
            expect(screen.getByRole('option', { name: '4K' })).toBeInTheDocument();
        },
    );

    it('uses readable full-width model choices instead of a cramped select', () => {
        render(<ImageGeneratorPanel {...baseProps} />);
        expect(screen.getByRole('radiogroup', { name: 'Image generation model' }).closest('.image-gen-field')).toHaveClass('image-gen-model-field');
        expect(screen.getByText(/\$0\.067 at 1K/)).toBeInTheDocument();
    });

    it('shows OpenAI-specific canvas, quality, and output estimate controls', () => {
        render(<ImageGeneratorPanel {...baseProps} model="gpt-image-2" />);

        expect(screen.getByRole('combobox', { name: 'Canvas' })).toHaveValue('1536x1024');
        expect(screen.getByRole('combobox', { name: 'Quality' })).toHaveValue('medium');
        expect(screen.queryByRole('combobox', { name: 'Aspect' })).not.toBeInTheDocument();
        expect(screen.getByText(/about \$0\.041 output/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Generate with GPT Image 2/i })).toBeInTheDocument();
    });
});
