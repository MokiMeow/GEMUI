import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProjectMemoryPanel } from './ProjectMemoryPanel';

const entries = [
    { id: 'older', text: 'Keep the sidebar compact', timestamp: 1 },
    { id: 'newer', text: 'Use the purple cinema palette', timestamp: 2 },
];

describe('ProjectMemoryPanel', () => {
    it('explains local project memory and lets the user delete entries', async () => {
        const user = userEvent.setup();
        const onDelete = vi.fn();
        const onClear = vi.fn();
        render(<ProjectMemoryPanel entries={entries} onDelete={onDelete} onClear={onClear} />);

        expect(screen.getByText(/stored with this project in this browser/i)).toBeInTheDocument();
        expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
            expect.stringContaining('Use the purple cinema palette'),
            expect.stringContaining('Keep the sidebar compact'),
        ]);
        await user.click(screen.getByRole('button', { name: 'Forget: Use the purple cinema palette' }));
        expect(onDelete).toHaveBeenCalledWith('newer');
        await user.click(screen.getByRole('button', { name: 'Clear project memory' }));
        expect(onClear).toHaveBeenCalledOnce();
    });

    it('shows a useful empty state without a clear action', () => {
        render(<ProjectMemoryPanel entries={[]} onDelete={vi.fn()} onClear={vi.fn()} />);
        expect(screen.getByText(/no remembered changes yet/i)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Clear project memory' })).not.toBeInTheDocument();
    });
});
