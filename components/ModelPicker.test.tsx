import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ModelPicker } from './ModelPicker';

describe('ModelPicker', () => {
    it('shows a compact selection and reveals purpose, connection, and price on demand', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<ModelPicker value="gemini-3.6-flash" connectedProviders={new Set(['google'])} onChange={onChange} />);

        await user.click(screen.getByRole('button', { name: /model: gemini 3.6 flash/i }));
        expect(screen.getByText('Recommended')).toBeInTheDocument();
        expect(screen.getAllByText(/per 1m tokens/i).length).toBeGreaterThan(0);
        expect(screen.getByText('Connected')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /gpt-5.6 luna/i }));
        expect(onChange).toHaveBeenCalledWith('gpt-5.6-luna');
    });
});
