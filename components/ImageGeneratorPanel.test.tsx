import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImageGeneratorPanel } from './ImageGeneratorPanel';

const baseProps = {
    prompt: '',
    model: 'gemini-3.1-flash-image' as const,
    aspectRatio: '1:1' as const,
    resolution: '1K' as const,
    isLoading: false,
    error: null,
    images: [],
    onPromptChange: vi.fn(),
    onModelChange: vi.fn(),
    onAspectRatioChange: vi.fn(),
    onResolutionChange: vi.fn(),
    onGenerate: vi.fn(),
    onUseAsReference: vi.fn(),
    onDownload: vi.fn(),
    onClear: vi.fn(),
    onDismissError: vi.fn(),
};

describe('ImageGeneratorPanel', () => {
    it('offers only the supported stable image models', () => {
        render(<ImageGeneratorPanel {...baseProps} />);

        expect(screen.getByRole('radio', { name: /3\.1 Flash Image/i })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('radio', { name: /3 Pro Image/i })).toHaveAttribute('aria-checked', 'false');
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

    it('keeps the model in a full-width field so long labels are not cramped', () => {
        render(<ImageGeneratorPanel {...baseProps} />);
        expect(screen.getByRole('radiogroup', { name: 'Image generation model' }).closest('.image-gen-field')).toHaveClass('image-gen-model-field');
        expect(screen.getByText(/\$0\.067 at 1K/)).toBeInTheDocument();
    });
});
