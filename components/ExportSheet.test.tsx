import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExportSheet } from './ExportSheet';

describe('ExportSheet', () => {
    it('separates deterministic exports from experimental conversions', () => {
        render(<ExportSheet
            disabled={false}
            onDownloadHtml={vi.fn()}
            onDownloadZip={vi.fn()}
            onDownloadPng={vi.fn()}
            onOpenCodeSandbox={vi.fn()}
            onOpenStackBlitz={vi.fn()}
            onDownloadTokens={vi.fn()}
            onShareLink={vi.fn()}
            onExperimentalExport={vi.fn()}
        />);

        expect(screen.getByRole('heading', { name: 'Trusted exports' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /download png/i })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Experimental conversions' })).toBeInTheDocument();
        expect(screen.getByText(/review and test converted code/i)).toBeInTheDocument();
    });
});
