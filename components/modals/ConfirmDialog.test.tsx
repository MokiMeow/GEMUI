import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
    it('does not run a destructive action until confirmation and runs it once', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        render(
            <ConfirmDialog
                isOpen
                title="Delete project?"
                description="This removes the project from this browser."
                confirmLabel="Delete project"
                onConfirm={onConfirm}
                onCancel={vi.fn()}
            />,
        );

        expect(onConfirm).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: 'Delete project' }));
        expect(onConfirm).toHaveBeenCalledOnce();
    });

    it('cancels without running the action', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        const onCancel = vi.fn();
        render(
            <ConfirmDialog
                isOpen
                title="Clear all?"
                description="This cannot be undone."
                confirmLabel="Clear all"
                onConfirm={onConfirm}
                onCancel={onCancel}
            />,
        );

        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onCancel).toHaveBeenCalledOnce();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});
