import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ReferenceImage } from '../types';
import { AttachmentTray } from './AttachmentTray';

const references = Array.from({ length: 5 }, (_, index): ReferenceImage => ({
    id: String(index),
    name: `reference-${index + 1}.png`,
    dataUrl: 'data:image/png;base64,eA==',
    base64: 'eA==',
    mimeType: 'image/png',
    role: 'style',
}));

describe('AttachmentTray', () => {
    it('exposes every filename, preview, role, and remove control to the keyboard', async () => {
        const user = userEvent.setup();
        const onPreview = vi.fn();
        const onRemove = vi.fn();
        const onRoleChange = vi.fn();

        render(<AttachmentTray
            references={references}
            maximum={14}
            onPreview={onPreview}
            onRemove={onRemove}
            onRoleChange={onRoleChange}
        />);

        for (const reference of references) {
            expect(screen.getByText(reference.name)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: `Preview ${reference.name}` })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: `Remove ${reference.name}` })).toBeInTheDocument();
            expect(screen.getByRole('combobox', { name: `Role for ${reference.name}` })).toBeInTheDocument();
        }

        await user.tab();
        expect(screen.getByRole('button', { name: 'Preview reference-1.png' })).toHaveFocus();
        await user.keyboard('{Enter}');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Role for reference-1.png' }), 'both');
        screen.getByRole('button', { name: 'Remove reference-1.png' }).focus();
        await user.keyboard('{Enter}');

        expect(onPreview).toHaveBeenCalledWith(references[0]);
        expect(onRoleChange).toHaveBeenCalledWith('0', 'both');
        expect(onRemove).toHaveBeenCalledWith('0');
        expect(screen.getByText('5 of 14 references')).toBeInTheDocument();
    });
});
