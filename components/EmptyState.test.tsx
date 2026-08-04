import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EmptyState from './EmptyState';

describe('EmptyState brand', () => {
    it('uses the provider-neutral Flash UI name', () => {
        render(<EmptyState
            hasStarted={false}
            hasApiKey
            isLoading={false}
            onAddApiKey={vi.fn()}
            onSurpriseMe={vi.fn()}
        />);

        expect(screen.getByRole('heading', { name: 'Flash UI' })).toBeInTheDocument();
    });
});
