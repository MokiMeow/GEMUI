import { createRef, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';

describe('Dialog', () => {
    it('is labelled, traps Tab, closes with Escape, and restores focus', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const initialFocusRef = createRef<HTMLButtonElement>();
        const Harness = () => {
            const [open, setOpen] = useState(false);
            return <>
                <button onClick={() => setOpen(true)}>Open settings</button>
                <Dialog
                    isOpen={open}
                    title="Settings"
                    onClose={() => { onClose(); setOpen(false); }}
                    initialFocusRef={initialFocusRef}
                >
                    <button ref={initialFocusRef}>First action</button>
                    <button>Last action</button>
                </Dialog>
            </>;
        };
        render(<Harness />);

        const opener = screen.getByRole('button', { name: 'Open settings' });
        await user.click(opener);
        const dialog = screen.getByRole('dialog', { name: 'Settings' });
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(await screen.findByRole('button', { name: 'First action' })).toHaveFocus();

        await user.tab({ shift: true });
        expect(screen.getByRole('button', { name: 'Close Settings' })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('button', { name: 'First action' })).toHaveFocus();

        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledOnce();
        expect(opener).toHaveFocus();
    });

    it('supports overlay dismissal but keeps required dialogs open', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const { rerender } = render(<Dialog isOpen title="Dismissible" onClose={onClose}>Body</Dialog>);

        await user.click(screen.getByTestId('dialog-overlay'));
        expect(onClose).toHaveBeenCalledOnce();

        onClose.mockClear();
        rerender(<Dialog isOpen title="Required" onClose={onClose} dismissible={false}>Body</Dialog>);
        await user.click(screen.getByTestId('dialog-overlay'));
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: /close required/i })).not.toBeInTheDocument();
    });
});
