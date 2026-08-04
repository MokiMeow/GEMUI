import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ViewportSelector } from './ViewportSelector';

describe('ViewportSelector', () => {
    it('opens viewport choices from one icon action', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<ViewportSelector value="laptop" onChange={onChange} />);

        const trigger = screen.getByRole('button', { name: 'Preview size: Laptop 1280 by 800' });
        expect(screen.queryByRole('menu', { name: 'Preview sizes' })).not.toBeInTheDocument();
        await user.click(trigger);
        const menu = screen.getByRole('menu', { name: 'Preview sizes' });
        expect(menu).toBeInTheDocument();
        await user.click(screen.getByRole('menuitemradio', { name: 'Mobile 390 by 844' }));
        expect(onChange).toHaveBeenCalledWith('mobile');
        expect(menu).not.toBeInTheDocument();
    });
});
