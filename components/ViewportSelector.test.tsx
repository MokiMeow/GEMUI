import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ViewportSelector } from './ViewportSelector';

describe('ViewportSelector', () => {
    it('announces dimensions and changes the active viewport', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<ViewportSelector value="laptop" onChange={onChange} />);

        const mobile = screen.getByRole('radio', { name: /mobile.*390.*844/i });
        expect(screen.getByRole('radio', { name: /laptop.*1280.*800/i })).toBeChecked();
        await user.click(mobile);
        expect(onChange).toHaveBeenCalledWith('mobile');
    });
});
