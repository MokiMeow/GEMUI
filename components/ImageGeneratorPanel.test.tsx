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

        expect(screen.getByRole('option', { name: 'Gemini 3.1 Flash Image' })).toHaveValue('gemini-3.1-flash-image');
        expect(screen.getByRole('option', { name: 'Gemini 3 Pro Image' })).toHaveValue('gemini-3-pro-image');
        expect(screen.queryByText(/preview/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/2\.5 flash image/i)).not.toBeInTheDocument();
    });

    it.each(['gemini-3.1-flash-image', 'gemini-3-pro-image'] as const)(
        'enables image size controls for %s',
        (model) => {
            render(<ImageGeneratorPanel {...baseProps} model={model} />);

            const sizeSelect = screen.getAllByRole('combobox')[2];
            expect(sizeSelect).toBeEnabled();
            expect(screen.getByRole('option', { name: '4K' })).toBeInTheDocument();
        },
    );
});
